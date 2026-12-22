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

import { MAX_PLANNER_TASKS_PER_DAY } from '../constants/planner.constants';

import { PlannerQueryDto } from '../dto/planner-query.dto';

import { CreatePlannerTaskDto } from '../dto/create-planner-task.dto';

import { UpdatePlannerTaskDto } from '../dto/update-planner-task.dto';

import { MovePlannerTaskDto } from '../dto/move-planner-task.dto';
import { PlannerOccurrenceService } from './planner-occurrence.service';
import {
  mapPlannerTask,
  plannerTaskSelect,
} from '../mappers/planner-task.mapper';

import {
  parsePlannerDate,
  resolvePlannerDateRange,
} from '../utils/planner-date.utils';

import {
  assertPlannerStatusTransition,
  assertPlannerTaskMovable,
  assertPlannerTaskRemovable,
} from '../utils/planner-status.utils';

import { DuplicatePlannerTaskDto } from '../dto/duplicate-planner-task.dto';

import { CopyPlannerWeekDto } from '../dto/copy-planner-week.dto';

import {
  addPlannerDays,
  formatPlannerDate,
  parsePlannerWeekStart,
} from '../utils/planner-date.utils';

import { PlannerSettingsService } from './planner-settings.service';
import { PlannerReminderService } from './planner-reminder.service';
import {
  validatePlannerTimezone,
  resolvePlannerScheduledAt,
} from '../utils/planner-time.utils';
import type { PlannerSchedulingDto } from '../dto/planner-scheduling.dto';

@Injectable()
export class PlannerService {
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
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (['P2034', 'P2025', 'P2002'].includes(error.code)) {
          throw new ConflictException(
            'Planner data has changed. Please refresh and try again.',
          );
        }
      }

      throw error;
    }
  }

  private async findTaskOrThrow(
    tx: Prisma.TransactionClient,
    userId: string,
    id: string,
  ) {
    const task = await tx.plannerTask.findFirst({
      where: {
        id,
        userId,
      },

      select: plannerTaskSelect,
    });

    if (!task) {
      throw new NotFoundException('Planner task not found.');
    }

    return task;
  }

  private async findDayTasks(
    tx: Prisma.TransactionClient,
    userId: string,
    scheduledDate: Date,
  ) {
    return tx.plannerTask.findMany({
      where: {
        userId,
        scheduledDate,
      },

      orderBy: [
        {
          sortOrder: 'asc',
        },
        {
          id: 'asc',
        },
      ],

      select: {
        id: true,
        sortOrder: true,
      },
    });
  }

  private async reorderDay(
    tx: Prisma.TransactionClient,
    userId: string,
    scheduledDate: Date,
    taskIds: string[],
  ) {
    for (let sortOrder = 0; sortOrder < taskIds.length; sortOrder++) {
      await tx.plannerTask.update({
        where: {
          id: taskIds[sortOrder],
          userId,
        },

        data: {
          scheduledDate,
          sortOrder,
        },
      });
    }
  }

  private assertDayCapacity(taskCount: number): void {
    if (taskCount >= MAX_PLANNER_TASKS_PER_DAY) {
      throw new BadRequestException(
        `A day cannot contain more than ${MAX_PLANNER_TASKS_PER_DAY} tasks.`,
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

  private async scheduling(
    tx: Prisma.TransactionClient,
    userId: string,
    date: Date,
    type: PlannerTaskType,
    dto: PlannerSchedulingDto,
    previous?: {
      scheduledTime: string | null;
      timezone: string | null;
      estimatedDurationMinutes: number | null;
      reminderMinutes: number[];
    },
  ) {
    const settings = await this.settings.getSettings(userId, tx);
    const timezone = validatePlannerTimezone(
      dto.timezone ?? previous?.timezone ?? settings.timezone,
    );
    if (type === PlannerTaskType.REST_DAY) {
      if (
        dto.scheduledTime != null ||
        dto.estimatedDurationMinutes != null ||
        dto.reminderMinutes?.length
      )
        throw new BadRequestException(
          'Rest days cannot have workout scheduling options.',
        );
      return {
        timezone,
        scheduledTime: null,
        estimatedDurationMinutes: null,
        reminderMinutes: [] as number[],
      };
    }
    const scheduledTime =
      dto.scheduledTime !== undefined
        ? dto.scheduledTime
        : (previous?.scheduledTime ?? null);
    const estimatedDurationMinutes =
      dto.estimatedDurationMinutes !== undefined
        ? dto.estimatedDurationMinutes
        : previous
          ? previous.estimatedDurationMinutes
          : settings.defaultWorkoutDuration;
    const reminderMinutes =
      dto.reminderMinutes ??
      previous?.reminderMinutes ??
      (scheduledTime ? settings.defaultReminderMinutes : []);
    if (scheduledTime) resolvePlannerScheduledAt(date, scheduledTime, timezone);
    return {
      timezone,
      scheduledTime,
      estimatedDurationMinutes,
      reminderMinutes,
    };
  }

  private async syncReminders(
    tx: Prisma.TransactionClient,
    userId: string,
    taskId: string,
    reminderMinutes: number[],
  ) {
    const settings = await this.settings.getSettings(userId, tx);
    await this.reminders.synchronize(tx, {
      userId,
      taskId,
      reminderMinutes,
      enabled: settings.remindersEnabled,
    });
  }

  // Get calendar tasks for a date range.

  async findAll(userId: string, query: PlannerQueryDto) {
    const { start, end } = resolvePlannerDateRange(query.from, query.to);

    await this.occurrenceService.synchronize(userId, start, end);

    const tasks = await this.prisma.plannerTask.findMany({
      where: {
        userId,

        scheduledDate: {
          gte: start,
          lt: end,
        },
      },

      orderBy: [{ scheduledDate: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],

      select: plannerTaskSelect,
    });

    return {
      from: query.from,
      to: query.to,
      total: tasks.length,
      items: tasks.map(mapPlannerTask),
    };
  }

  // Get a single planner task.

  async findOne(userId: string, id: string) {
    const task = await this.prisma.plannerTask.findFirst({
      where: {
        id,
        userId,
      },

      select: plannerTaskSelect,
    });

    if (!task) {
      throw new NotFoundException('Planner task not found.');
    }

    return mapPlannerTask(task);
  }

  // Schedule a workout routine.

  async create(userId: string, dto: CreatePlannerTaskDto) {
    const scheduledDate = parsePlannerDate(dto.scheduledDate);

    return this.runTransaction(async (tx) => {
      if (dto.type === PlannerTaskType.WORKOUT && !dto.routineId)
        throw new BadRequestException('Workout routine is required.');
      if (dto.type === PlannerTaskType.REST_DAY && dto.routineId)
        throw new BadRequestException('Rest days cannot have a routine.');
      const routine = dto.routineId
        ? await this.findAvailableRoutine(tx, userId, dto.routineId)
        : null;
      const scheduling = await this.scheduling(
        tx,
        userId,
        scheduledDate,
        dto.type,
        dto,
      );

      const dayTasks = await this.findDayTasks(tx, userId, scheduledDate);

      this.assertDayCapacity(dayTasks.length);

      const created = await tx.plannerTask.create({
        data: {
          userId,

          type: dto.type,

          status: PlannerTaskStatus.PENDING,

          title: routine?.name ?? 'Rest day',

          description: dto.description?.trim() || null,

          scheduledDate,

          sortOrder: dayTasks.length,

          routineId: routine?.id ?? null,
          ...scheduling,
        },

        select: {
          id: true,
        },
      });

      const taskIds = dayTasks.map((task) => task.id);

      const targetIndex = Math.min(
        dto.sortOrder ?? taskIds.length,
        taskIds.length,
      );

      taskIds.splice(targetIndex, 0, created.id);

      await this.reorderDay(tx, userId, scheduledDate, taskIds);

      await this.syncReminders(
        tx,
        userId,
        created.id,
        scheduling.reminderMinutes,
      );
      const task = await this.findTaskOrThrow(tx, userId, created.id);

      return mapPlannerTask(task);
    });
  }

  // Move or reorder a pending task.

  async move(userId: string, id: string, dto: MovePlannerTaskDto) {
    const targetDate = parsePlannerDate(dto.scheduledDate);

    return this.runTransaction(async (tx) => {
      const task = await this.findTaskOrThrow(tx, userId, id);

      assertPlannerTaskMovable(task.status);

      const sourceDate = task.scheduledDate;

      const isSameDay = sourceDate.getTime() === targetDate.getTime();

      const sourceTasks = await this.findDayTasks(tx, userId, sourceDate);

      const sourceIds = sourceTasks
        .filter((item) => item.id !== id)
        .map((item) => item.id);

      const targetIds = isSameDay
        ? [...sourceIds]
        : (await this.findDayTasks(tx, userId, targetDate)).map(
            (item) => item.id,
          );

      if (!isSameDay) {
        this.assertDayCapacity(targetIds.length);
      }

      const targetIndex = Math.min(dto.sortOrder, targetIds.length);

      targetIds.splice(targetIndex, 0, id);

      if (!isSameDay) {
        await this.reorderDay(tx, userId, sourceDate, sourceIds);
      }

      await this.reorderDay(tx, userId, targetDate, targetIds);

      if (!isSameDay) {
        if (task.scheduledTime)
          resolvePlannerScheduledAt(
            targetDate,
            task.scheduledTime,
            task.timezone ?? 'UTC',
          );
        await this.syncReminders(tx, userId, id, task.reminderMinutes);
      }
      const updated = await this.findTaskOrThrow(tx, userId, id);

      return mapPlannerTask(updated);
    });
  }

  // Update description or manual status.

  async update(userId: string, id: string, dto: UpdatePlannerTaskDto) {
    return this.runTransaction(async (tx) => {
      const task = await this.findTaskOrThrow(tx, userId, id);

      const data: Prisma.PlannerTaskUpdateInput = {};

      if (dto.description !== undefined) {
        data.description = dto.description?.trim() || null;
      }

      if (dto.status !== undefined) {
        assertPlannerStatusTransition(task.status, dto.status);

        if (dto.status !== task.status) {
          data.status = dto.status;
          data.completedAt = null;
        }
      }

      const changesSchedule =
        dto.scheduledTime !== undefined ||
        dto.timezone !== undefined ||
        dto.estimatedDurationMinutes !== undefined ||
        dto.reminderMinutes !== undefined;
      if (changesSchedule) {
        if (
          task.status !== PlannerTaskStatus.PENDING &&
          task.status !== PlannerTaskStatus.SKIPPED
        )
          throw new BadRequestException('This task cannot be rescheduled.');
        Object.assign(
          data,
          await this.scheduling(
            tx,
            userId,
            task.scheduledDate,
            task.type,
            dto,
            task,
          ),
        );
      }

      if (Object.keys(data).length === 0) {
        return mapPlannerTask(task);
      }

      const updated = await tx.plannerTask.update({
        where: {
          id,
          userId,
        },

        data,

        select: plannerTaskSelect,
      });

      if (changesSchedule || dto.status !== undefined)
        await this.syncReminders(tx, userId, id, updated.reminderMinutes);
      return mapPlannerTask(updated);
    });
  }

  // Remove a pending or skipped task.

  async remove(userId: string, id: string) {
    return this.runTransaction(async (tx) => {
      const task = await this.findTaskOrThrow(tx, userId, id);

      assertPlannerTaskRemovable(task.status);

      if (task.recurrenceId && task.occurrenceDate) {
        await tx.plannerRecurrenceException.upsert({
          where: {
            recurrenceId_occurrenceDate: {
              recurrenceId: task.recurrenceId,
              occurrenceDate: task.occurrenceDate,
            },
          },

          create: {
            recurrenceId: task.recurrenceId,
            occurrenceDate: task.occurrenceDate,
          },

          update: {},
        });
      }

      await tx.plannerTask.delete({
        where: {
          id,
          userId,
        },
      });

      const remainingTasks = await this.findDayTasks(
        tx,
        userId,
        task.scheduledDate,
      );

      await this.reorderDay(
        tx,
        userId,
        task.scheduledDate,
        remainingTasks.map((item) => item.id),
      );

      return {
        id,
        deleted: true,
      };
    });
  }

  private async cloneWorkoutTask(
    tx: Prisma.TransactionClient,
    userId: string,
    source: {
      type: PlannerTaskType;
      routineId: string | null;
      description: string | null;
      scheduledTime: string | null;
      timezone: string | null;
      estimatedDurationMinutes: number | null;
      reminderMinutes: number[];
    },
    scheduledDate: Date,
    sortOrder?: number,
  ) {
    if (source.type === PlannerTaskType.WORKOUT && !source.routineId)
      throw new BadRequestException('The source workout is unavailable.');
    const routine = source.routineId
      ? await this.findAvailableRoutine(tx, userId, source.routineId)
      : null;
    const scheduling = await this.scheduling(
      tx,
      userId,
      scheduledDate,
      source.type,
      {},
      source,
    );

    const dayTasks = await this.findDayTasks(tx, userId, scheduledDate);

    this.assertDayCapacity(dayTasks.length);

    const created = await tx.plannerTask.create({
      data: {
        userId,
        type: source.type,
        status: PlannerTaskStatus.PENDING,
        title: routine?.name ?? 'Rest day',
        description: source.description,
        routineId: routine?.id ?? null,
        ...scheduling,
        scheduledDate,
        sortOrder: dayTasks.length,
      },
      select: {
        id: true,
      },
    });

    const taskIds = dayTasks.map((task) => task.id);

    taskIds.splice(
      Math.min(sortOrder ?? taskIds.length, taskIds.length),
      0,
      created.id,
    );

    await this.reorderDay(tx, userId, scheduledDate, taskIds);

    await this.syncReminders(
      tx,
      userId,
      created.id,
      scheduling.reminderMinutes,
    );
    return created.id;
  }

  async duplicate(userId: string, id: string, dto: DuplicatePlannerTaskDto) {
    const scheduledDate = parsePlannerDate(dto.scheduledDate);

    return this.runTransaction(async (tx) => {
      const source = await this.findTaskOrThrow(tx, userId, id);

      const createdId = await this.cloneWorkoutTask(
        tx,
        userId,
        source,
        scheduledDate,
        dto.sortOrder,
      );

      const created = await this.findTaskOrThrow(tx, userId, createdId);

      return mapPlannerTask(created);
    });
  }

  async copyWeek(userId: string, dto: CopyPlannerWeekDto) {
    const sourceStart = parsePlannerWeekStart(dto.sourceWeekStart);

    const targetStart = parsePlannerWeekStart(dto.targetWeekStart);

    if (sourceStart.getTime() === targetStart.getTime()) {
      throw new BadRequestException(
        'Source and target weeks must be different.',
      );
    }

    return this.runTransaction(async (tx) => {
      await this.occurrenceService.generate(
        tx,
        userId,
        sourceStart,
        addPlannerDays(sourceStart, 7),
      );
      await this.occurrenceService.generate(
        tx,
        userId,
        targetStart,
        addPlannerDays(targetStart, 7),
      );
      const sourceTasks = await tx.plannerTask.findMany({
        where: {
          userId,
          scheduledDate: {
            gte: sourceStart,
            lt: addPlannerDays(sourceStart, 7),
          },
          ...(!dto.includeSkipped
            ? {
                status: {
                  not: PlannerTaskStatus.SKIPPED,
                },
              }
            : {}),
        },
        orderBy: [
          { scheduledDate: 'asc' },
          { sortOrder: 'asc' },
          { id: 'asc' },
        ],
        select: {
          type: true,
          routineId: true,
          description: true,
          scheduledDate: true,
          scheduledTime: true,
          timezone: true,
          estimatedDurationMinutes: true,
          reminderMinutes: true,
        },
      });

      const createdIds: string[] = [];

      for (const source of sourceTasks) {
        const dayOffset = Math.round(
          (source.scheduledDate.getTime() - sourceStart.getTime()) / 86_400_000,
        );

        const targetDate = addPlannerDays(targetStart, dayOffset);

        const id = await this.cloneWorkoutTask(tx, userId, source, targetDate);

        createdIds.push(id);
      }

      const tasks = await tx.plannerTask.findMany({
        where: {
          userId,
          id: {
            in: createdIds,
          },
        },
        orderBy: [{ scheduledDate: 'asc' }, { sortOrder: 'asc' }],
        select: plannerTaskSelect,
      });

      return {
        sourceWeekStart: formatPlannerDate(sourceStart),
        targetWeekStart: formatPlannerDate(targetStart),
        total: tasks.length,
        items: tasks.map(mapPlannerTask),
      };
    });
  }
}
