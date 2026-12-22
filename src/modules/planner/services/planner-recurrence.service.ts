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
} from '../mappers/planner-recurrence.mapper';

import {
  addPlannerDays,
  formatPlannerDate,
  parsePlannerDate,
} from '../utils/planner-date.utils';

import { matchesRecurrenceDate } from '../utils/planner-recurrence.utils';

import { PlannerOccurrenceService } from './planner-occurrence.service';

@Injectable()
export class PlannerRecurrenceService {
  constructor(
    private readonly prisma: PrismaService,

    private readonly occurrenceService: PlannerOccurrenceService,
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
  ) {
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

  private getToday(): Date {
    return parsePlannerDate(formatPlannerDate(new Date()));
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

      for (let index = 0; index < tasks.length; index++) {
        const task = tasks[index];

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

  async findAll(userId: string) {
    const recurrences = await this.prisma.plannerRecurrence.findMany({
      where: {
        userId,
      },

      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],

      select: plannerRecurrenceSelect,
    });

    return {
      total: recurrences.length,
      items: recurrences.map(mapPlannerRecurrence),
    };
  }

  async findOne(userId: string, id: string) {
    const recurrence = await this.prisma.plannerRecurrence.findFirst({
      where: {
        id,
        userId,
      },

      select: plannerRecurrenceSelect,
    });

    if (!recurrence) {
      throw new NotFoundException('Planner recurrence not found.');
    }

    return mapPlannerRecurrence(recurrence);
  }

  async create(userId: string, dto: CreateRecurrenceDto) {
    const startDate = parsePlannerDate(dto.startDate);

    const endDate = dto.endDate ? parsePlannerDate(dto.endDate) : null;

    this.validateDateRange(startDate, endDate);

    return this.runTransaction(async (tx) => {
      await this.assertActiveLimit(tx, userId);

      const routine = await tx.workoutRoutine.findFirst({
        where: {
          id: dto.routineId,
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

          isActive: true,
        },

        select: plannerRecurrenceSelect,
      });

      const from = new Date(
        Math.max(startDate.getTime(), this.getToday().getTime()),
      );

      await this.occurrenceService.generate(
        tx,
        userId,
        from,
        addPlannerDays(from, RECURRENCE_GENERATION_DAYS),
      );

      return mapPlannerRecurrence(recurrence);
    });
  }

  async update(userId: string, id: string, dto: UpdateRecurrenceDto) {
    return this.runTransaction(async (tx) => {
      const existing = await this.findOrThrow(tx, userId, id);

      const endDate =
        dto.endDate === undefined
          ? existing.endDate
          : dto.endDate === null
            ? null
            : parsePlannerDate(dto.endDate);

      this.validateDateRange(existing.startDate, endDate);

      if (dto.isActive === true && !existing.isActive) {
        await this.assertActiveLimit(tx, userId);
      }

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

          isActive: dto.isActive,
        },

        select: plannerRecurrenceSelect,
      });

      const today = this.getToday();

      const futureTasks = await tx.plannerTask.findMany({
        where: {
          userId,
          recurrenceId: id,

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

      const removableTasks = futureTasks.filter(
        (task) =>
          task.occurrenceDate !== null &&
          task.occurrenceDate.getTime() === task.scheduledDate.getTime() &&
          (!updated.isActive ||
            !matchesRecurrenceDate(updated, task.occurrenceDate)),
      );

      if (removableTasks.length) {
        await tx.plannerTask.deleteMany({
          where: {
            userId,
            id: {
              in: removableTasks.map((task) => task.id),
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

      if (dto.description !== undefined) {
        await tx.plannerTask.updateMany({
          where: {
            userId,
            recurrenceId: id,
            status: PlannerTaskStatus.PENDING,
            scheduledDate: {
              gte: today,
            },
          },

          data: {
            description: updated.description,
          },
        });
      }

      if (updated.isActive) {
        await this.occurrenceService.generate(
          tx,
          userId,
          today,
          addPlannerDays(today, RECURRENCE_GENERATION_DAYS),
        );
      }

      return mapPlannerRecurrence(updated);
    });
  }

  async remove(userId: string, id: string) {
    await this.update(userId, id, {
      isActive: false,
    });

    return {
      id,
      deleted: true,
      isActive: false,
    };
  }
}
