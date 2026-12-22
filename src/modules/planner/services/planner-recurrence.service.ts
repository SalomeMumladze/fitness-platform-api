import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';

import {
  PlannerTaskStatus,
  PlannerTaskType,
} from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import {
  MAX_ACTIVE_RECURRENCES,
  RECURRENCE_GENERATION_DAYS,
} from '../constants/planner.constants';

import { CreateRecurrenceDto } from '../dto/create-recurrence.dto';
import { UpdateRecurrenceDto } from '../dto/update-recurrence.dto';

import {
  mapPlannerRecurrence,
  plannerRecurrenceSelect,
  type PlannerRecurrenceRecord,
} from '../mappers/planner-recurrence.mapper';

import {
  addPlannerDays,
  formatPlannerDate,
  parsePlannerDate,
} from '../utils/planner-date.utils';

import { matchesRecurrenceDate } from '../utils/planner-recurrence.utils';

import {
  mergePlannerSchedule,
  validatePlannerScheduleDate,
} from '../utils/planner-scheduling.utils';

import { getPlannerToday } from '../utils/planner-time.utils';

import { PlannerOccurrenceService } from './planner-occurrence.service';
import { PlannerSettingsService } from './planner-settings.service';
import { PlannerReminderService } from './planner-reminder.service';

@Injectable()
export class PlannerRecurrenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly occurrenceService: PlannerOccurrenceService,
    private readonly settings: PlannerSettingsService,
    private readonly reminders: PlannerReminderService,
  ) {}

  private async runTransaction<T>(
    callback: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.$transaction(callback, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 30000,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        ['P2034', 'P2025', 'P2002'].includes(error.code)
      ) {
        throw new ConflictException(
          'Recurrence data has changed. Please retry.',
        );
      }

      throw error;
    }
  }

  private async findOrThrow(
    tx: Prisma.TransactionClient,
    userId: string,
    id: string,
  ): Promise<PlannerRecurrenceRecord> {
    const recurrence = await tx.plannerRecurrence.findFirst({
      where: {
        id,
        userId,
      },
      select: plannerRecurrenceSelect,
    });

    if (!recurrence) {
      throw new NotFoundException('Planner recurrence not found.');
    }

    return recurrence;
  }

  private validateDateRange(startDate: Date, endDate: Date | null): void {
    if (endDate && endDate.getTime() < startDate.getTime()) {
      throw new BadRequestException('End date cannot be before start date.');
    }
  }

  private getToday(timezone: string): Date {
    return parsePlannerDate(getPlannerToday(timezone));
  }

  private async assertActiveLimit(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<void> {
    const count = await tx.plannerRecurrence.count({
      where: {
        userId,
        isActive: true,
      },
    });

    if (count >= MAX_ACTIVE_RECURRENCES) {
      throw new BadRequestException(
        `Maximum ${MAX_ACTIVE_RECURRENCES} active recurrences allowed.`,
      );
    }
  }

  private async findAvailableRoutine(
    tx: Prisma.TransactionClient,
    userId: string,
    routineId: string,
  ) {
    const routine = await tx.workoutRoutine.findFirst({
      where: {
        id: routineId,
        userId,
        deletedAt: null,
      },

      select: {
        id: true,
        name: true,

        exercises: {
          select: {
            exercise: {
              select: {
                isActive: true,
                deletedAt: true,
                ownerId: true,
              },
            },
          },
        },
      },
    });

    if (!routine) {
      throw new NotFoundException('Workout routine not found.');
    }

    const hasUnavailableExercises = routine.exercises.some(
      ({ exercise }) =>
        !exercise.isActive ||
        exercise.deletedAt !== null ||
        (exercise.ownerId !== null && exercise.ownerId !== userId),
    );

    if (hasUnavailableExercises) {
      throw new BadRequestException(
        'The routine contains unavailable exercises.',
      );
    }

    return routine;
  }

  private async reorderDates(
    tx: Prisma.TransactionClient,
    userId: string,
    dates: Date[],
  ): Promise<void> {
    const uniqueDates = new Set(dates.map(formatPlannerDate));

    for (const value of uniqueDates) {
      const scheduledDate = parsePlannerDate(value);

      const tasks = await tx.plannerTask.findMany({
        where: {
          userId,
          scheduledDate,
        },

        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],

        select: {
          id: true,
          sortOrder: true,
        },
      });

      for (const [index, task] of tasks.entries()) {
        if (task.sortOrder === index) {
          continue;
        }

        await tx.plannerTask.update({
          where: {
            id: task.id,
            userId,
          },

          data: {
            sortOrder: index,
          },
        });
      }
    }
  }

  private async synchronizeFutureTasks(
    tx: Prisma.TransactionClient,
    userId: string,
    recurrence: PlannerRecurrenceRecord,
    today: Date,
    options: {
      updateDescription: boolean;
      updateSchedule: boolean;
      remindersEnabled: boolean;
    },
  ): Promise<void> {
    const futureTasks = await tx.plannerTask.findMany({
      where: {
        userId,
        recurrenceId: recurrence.id,
        status: PlannerTaskStatus.PENDING,

        scheduledDate: {
          gte: today,
        },

        occurrenceDate: {
          gte: today,
        },
      },

      select: {
        id: true,
        occurrenceDate: true,
        scheduledDate: true,
      },
    });

    const removableTasks = futureTasks.filter((task) => {
      if (!task.occurrenceDate) {
        return false;
      }

      const wasMoved =
        task.occurrenceDate.getTime() !== task.scheduledDate.getTime();

      if (wasMoved) {
        return false;
      }

      return (
        !recurrence.isActive ||
        !matchesRecurrenceDate(recurrence, task.occurrenceDate)
      );
    });

    const removableIds = new Set(removableTasks.map((task) => task.id));

    if (removableIds.size) {
      await tx.plannerTask.deleteMany({
        where: {
          userId,
          recurrenceId: recurrence.id,

          id: {
            in: [...removableIds],
          },

          status: PlannerTaskStatus.PENDING,
        },
      });

      await this.reorderDates(
        tx,
        userId,
        removableTasks.map((task) => task.scheduledDate),
      );
    }

    if (!options.updateDescription && !options.updateSchedule) {
      return;
    }

    for (const task of futureTasks) {
      if (removableIds.has(task.id) || !task.occurrenceDate) {
        continue;
      }

      const wasMoved =
        task.occurrenceDate.getTime() !== task.scheduledDate.getTime();

      if (wasMoved) {
        continue;
      }

      const data: Prisma.PlannerTaskUpdateInput = {};

      if (options.updateDescription) {
        data.description = recurrence.description;
      }

      if (options.updateSchedule) {
        validatePlannerScheduleDate(task.scheduledDate, recurrence);

        data.scheduledTime = recurrence.scheduledTime;

        data.timezone = recurrence.timezone;

        data.estimatedDurationMinutes = recurrence.estimatedDurationMinutes;

        data.reminderMinutes = recurrence.reminderMinutes;
      }

      await tx.plannerTask.update({
        where: {
          id: task.id,
          userId,
        },
        data,
      });

      if (options.updateSchedule) {
        await this.reminders.synchronize(tx, {
          userId,
          taskId: task.id,

          reminderMinutes: recurrence.reminderMinutes,

          enabled: options.remindersEnabled,
        });
      }
    }
  }

  // List recurrences

  async findAll(userId: string) {
    const recurrences = await this.prisma.plannerRecurrence.findMany({
      where: {
        userId,
      },

      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],

      select: plannerRecurrenceSelect,
    });

    return {
      total: recurrences.length,
      items: recurrences.map(mapPlannerRecurrence),
    };
  }

  // Get recurrence details

  async findOne(userId: string, id: string) {
    const recurrence = await this.findOrThrow(this.prisma, userId, id);

    return mapPlannerRecurrence(recurrence);
  }

  // Create recurrence

  async create(userId: string, dto: CreateRecurrenceDto) {
    const startDate = parsePlannerDate(dto.startDate);

    const endDate = dto.endDate ? parsePlannerDate(dto.endDate) : null;

    this.validateDateRange(startDate, endDate);

    return this.runTransaction(async (tx) => {
      await this.assertActiveLimit(tx, userId);

      const routine = await this.findAvailableRoutine(
        tx,
        userId,
        dto.routineId,
      );

      const settings = await this.settings.getSettings(userId, tx);

      const schedule = mergePlannerSchedule(dto, {
        scheduledTime: null,

        timezone: settings.timezone,

        estimatedDurationMinutes: settings.defaultWorkoutDuration,

        reminderMinutes: dto.scheduledTime
          ? settings.defaultReminderMinutes
          : [],
      });

      const today = this.getToday(schedule.timezone ?? settings.timezone);

      const generationStartDate = new Date(
        Math.max(startDate.getTime(), today.getTime()),
      );

      if (endDate && endDate.getTime() < generationStartDate.getTime()) {
        throw new BadRequestException(
          'Recurrence end date is already in the past.',
        );
      }

      const recurrence = await tx.plannerRecurrence.create({
        data: {
          userId,
          routineId: routine.id,

          type: PlannerTaskType.WORKOUT,

          title: routine.name,
          description: dto.description?.trim() || null,

          weekdays: [...dto.weekdays].sort((a, b) => a - b),

          interval: dto.interval ?? 1,

          startDate,
          endDate,
          generationStartDate,

          ...schedule,

          isActive: true,
        },

        select: plannerRecurrenceSelect,
      });

      await this.occurrenceService.generate(
        tx,
        userId,
        generationStartDate,
        addPlannerDays(generationStartDate, RECURRENCE_GENERATION_DAYS),
      );

      return mapPlannerRecurrence(recurrence);
    });
  }

  // Update recurrence

  async update(userId: string, id: string, dto: UpdateRecurrenceDto) {
    return this.runTransaction(async (tx) => {
      const existing = await this.findOrThrow(tx, userId, id);

      const settings = await this.settings.getSettings(userId, tx);

      const schedule = mergePlannerSchedule(dto, {
        scheduledTime: existing.scheduledTime,

        timezone: existing.timezone ?? settings.timezone,

        estimatedDurationMinutes: existing.estimatedDurationMinutes,

        reminderMinutes: existing.reminderMinutes,
      });

      const today = this.getToday(schedule.timezone ?? settings.timezone);

      const endDate =
        dto.endDate === undefined
          ? existing.endDate
          : dto.endDate === null
            ? null
            : parsePlannerDate(dto.endDate);

      this.validateDateRange(existing.startDate, endDate);

      const isActive = dto.isActive ?? existing.isActive;

      const isResuming = isActive && !existing.isActive;

      if (isResuming) {
        await this.assertActiveLimit(tx, userId);

        if (!existing.routineId) {
          throw new BadRequestException(
            'The recurrence routine is unavailable.',
          );
        }

        await this.findAvailableRoutine(tx, userId, existing.routineId);

        if (endDate && endDate.getTime() < today.getTime()) {
          throw new BadRequestException(
            'An expired recurrence cannot be resumed.',
          );
        }
      }

      const changesRule =
        dto.weekdays !== undefined ||
        dto.interval !== undefined ||
        dto.endDate !== undefined;

      const changesSchedule =
        dto.scheduledTime !== undefined ||
        dto.timezone !== undefined ||
        dto.estimatedDurationMinutes !== undefined ||
        dto.reminderMinutes !== undefined;

      const changesDescription = dto.description !== undefined;

      const generationStartDate =
        changesRule || changesSchedule || changesDescription || isResuming
          ? new Date(
              Math.max(
                existing.startDate.getTime(),
                today.getTime(),
                existing.generationStartDate?.getTime() ??
                  existing.startDate.getTime(),
              ),
            )
          : existing.generationStartDate;

      const updated = await tx.plannerRecurrence.update({
        where: {
          id,
          userId,
        },

        data: {
          weekdays:
            dto.weekdays === undefined
              ? undefined
              : [...dto.weekdays].sort((a, b) => a - b),

          interval: dto.interval,

          endDate,

          description:
            dto.description === undefined
              ? undefined
              : dto.description?.trim() || null,

          isActive,
          generationStartDate,

          ...schedule,
        },

        select: plannerRecurrenceSelect,
      });

      await this.synchronizeFutureTasks(tx, userId, updated, today, {
        updateDescription: changesDescription,

        updateSchedule: changesSchedule,

        remindersEnabled: settings.remindersEnabled,
      });

      if (updated.isActive) {
        const from = new Date(
          Math.max(
            today.getTime(),
            updated.startDate.getTime(),
            updated.generationStartDate?.getTime() ??
              updated.startDate.getTime(),
          ),
        );

        await this.occurrenceService.generate(
          tx,
          userId,
          from,
          addPlannerDays(from, RECURRENCE_GENERATION_DAYS),
        );
      }

      return mapPlannerRecurrence(updated);
    });
  }

  // Pause recurrence

  async pause(userId: string, id: string) {
    return this.update(userId, id, {
      isActive: false,
    });
  }

  // Resume recurrence

  async resume(userId: string, id: string) {
    return this.update(userId, id, {
      isActive: true,
    });
  }

  // Soft removal — preserve workout history

  async remove(userId: string, id: string) {
    await this.pause(userId, id);

    return {
      id,
      deleted: true,
      isActive: false,
    };
  }
}
