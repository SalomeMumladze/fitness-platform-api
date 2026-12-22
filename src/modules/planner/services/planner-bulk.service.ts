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
  MAX_PLANNER_BULK_TASKS,
  MAX_PLANNER_TASKS_PER_DAY,
} from '../constants/planner.constants';

import {
  PlannerBulkAction,
  PlannerBulkActionDto,
} from '../dto/planner-bulk-action.dto';

import {
  mapPlannerTask,
  plannerTaskSelect,
  type PlannerTaskRecord,
} from '../mappers/planner-task.mapper';

import {
  formatPlannerDate,
  parsePlannerDate,
} from '../utils/planner-date.utils';

import {
  assertPlannerStatusTransition,
  assertPlannerTaskMovable,
  assertPlannerTaskRemovable,
} from '../utils/planner-status.utils';

import { validatePlannerScheduleDate } from '../utils/planner-scheduling.utils';

import { PlannerSettingsService } from './planner-settings.service';
import { PlannerReminderService } from './planner-reminder.service';
import { PlannerOccurrenceService } from './planner-occurrence.service';

import { addPlannerDays } from '../utils/planner-date.utils';

@Injectable()
export class PlannerBulkService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: PlannerSettingsService,
    private readonly reminders: PlannerReminderService,
    private readonly occurrences: PlannerOccurrenceService,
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
          'Planner data has changed. Please refresh and retry.',
        );
      }

      throw error;
    }
  }

  private async findTasks(
    tx: Prisma.TransactionClient,
    userId: string,
    taskIds: string[],
  ): Promise<PlannerTaskRecord[]> {
    const tasks = await tx.plannerTask.findMany({
      where: {
        userId,
        id: {
          in: taskIds,
        },
      },

      orderBy: [{ scheduledDate: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],

      select: plannerTaskSelect,
    });

    if (tasks.length !== taskIds.length) {
      throw new NotFoundException('One or more planner tasks were not found.');
    }

    return tasks;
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

  private async getTargetState(
    tx: Prisma.TransactionClient,
    userId: string,
    targetDate: Date,
    excludedIds: string[] = [],
  ) {
    const result = await tx.plannerTask.aggregate({
      where: {
        userId,
        scheduledDate: targetDate,

        ...(excludedIds.length
          ? {
              id: {
                notIn: excludedIds,
              },
            }
          : {}),
      },

      _count: {
        _all: true,
      },

      _max: {
        sortOrder: true,
      },
    });

    return {
      count: result._count._all,
      nextOrder: (result._max.sortOrder ?? -1) + 1,
    };
  }

  private assertCapacity(currentCount: number, incomingCount: number): void {
    if (currentCount + incomingCount > MAX_PLANNER_TASKS_PER_DAY) {
      throw new BadRequestException(
        `A day cannot contain more than ${MAX_PLANNER_TASKS_PER_DAY} tasks.`,
      );
    }
  }

  private async synchronizeReminders(
    tx: Prisma.TransactionClient,
    userId: string,
    taskId: string,
    reminderMinutes: number[],
    enabled: boolean,
  ): Promise<void> {
    await this.reminders.synchronize(tx, {
      userId,
      taskId,
      reminderMinutes,
      enabled,
    });
  }

  // Bulk move

  private async moveTasks(
    tx: Prisma.TransactionClient,
    userId: string,
    tasks: PlannerTaskRecord[],
    targetDate: Date,
    remindersEnabled: boolean,
  ): Promise<string[]> {
    for (const task of tasks) {
      assertPlannerTaskMovable(task.status);

      validatePlannerScheduleDate(targetDate, task);
    }

    const movingTasks = tasks.filter(
      (task) => task.scheduledDate.getTime() !== targetDate.getTime(),
    );

    if (!movingTasks.length) {
      return tasks.map((task) => task.id);
    }

    const targetState = await this.getTargetState(tx, userId, targetDate);

    this.assertCapacity(targetState.count, movingTasks.length);

    let nextOrder = targetState.nextOrder;

    for (const task of movingTasks) {
      await tx.plannerTask.update({
        where: {
          id: task.id,
          userId,
        },

        data: {
          scheduledDate: targetDate,
          sortOrder: nextOrder++,
        },
      });

      await this.synchronizeReminders(
        tx,
        userId,
        task.id,
        task.reminderMinutes,
        remindersEnabled,
      );
    }

    await this.reorderDates(tx, userId, [
      ...movingTasks.map((task) => task.scheduledDate),
      targetDate,
    ]);

    return tasks.map((task) => task.id);
  }

  // Bulk duplicate

  private async duplicateTasks(
    tx: Prisma.TransactionClient,
    userId: string,
    tasks: PlannerTaskRecord[],
    targetDate: Date,
    remindersEnabled: boolean,
  ): Promise<string[]> {
    const routineIds = [
      ...new Set(
        tasks.flatMap((task) => (task.routineId ? [task.routineId] : [])),
      ),
    ];

    const routines = await tx.workoutRoutine.findMany({
      where: {
        userId,
        deletedAt: null,

        id: {
          in: routineIds,
        },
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

    const routineMap = new Map(
      routines.map((routine) => [routine.id, routine]),
    );

    for (const task of tasks) {
      if (task.type === PlannerTaskType.WORKOUT) {
        const routine = task.routineId
          ? routineMap.get(task.routineId)
          : undefined;

        if (!routine) {
          throw new BadRequestException(
            'One or more workout routines are unavailable.',
          );
        }

        const unavailable = routine.exercises.some(
          ({ exercise }) =>
            !exercise.isActive ||
            exercise.deletedAt !== null ||
            (exercise.ownerId !== null && exercise.ownerId !== userId),
        );

        if (unavailable) {
          throw new BadRequestException(
            'A routine contains unavailable exercises.',
          );
        }
      }

      validatePlannerScheduleDate(targetDate, task);
    }

    const targetState = await this.getTargetState(tx, userId, targetDate);

    this.assertCapacity(targetState.count, tasks.length);

    let nextOrder = targetState.nextOrder;

    const createdIds: string[] = [];

    for (const task of tasks) {
      const routine = task.routineId
        ? routineMap.get(task.routineId)
        : undefined;

      const isRestDay = task.type === PlannerTaskType.REST_DAY;

      const created = await tx.plannerTask.create({
        data: {
          userId,

          type: task.type,
          status: PlannerTaskStatus.PENDING,

          title: isRestDay ? 'Rest day' : (routine?.name ?? task.title),

          description: task.description,

          routineId: isRestDay ? null : (routine?.id ?? null),

          scheduledDate: targetDate,

          scheduledTime: isRestDay ? null : task.scheduledTime,

          timezone: task.timezone,

          estimatedDurationMinutes: isRestDay
            ? null
            : task.estimatedDurationMinutes,

          reminderMinutes: isRestDay ? [] : task.reminderMinutes,

          sortOrder: nextOrder++,
        },

        select: {
          id: true,
          reminderMinutes: true,
        },
      });

      createdIds.push(created.id);

      await this.synchronizeReminders(
        tx,
        userId,
        created.id,
        created.reminderMinutes,
        remindersEnabled,
      );
    }

    return createdIds;
  }

  // Bulk skip / restore

  private async changeStatus(
    tx: Prisma.TransactionClient,
    userId: string,
    tasks: PlannerTaskRecord[],
    status: PlannerTaskStatus,
    remindersEnabled: boolean,
  ): Promise<string[]> {
    for (const task of tasks) {
      assertPlannerStatusTransition(task.status, status);
    }

    const changedTasks = tasks.filter((task) => task.status !== status);

    if (!changedTasks.length) {
      return tasks.map((task) => task.id);
    }

    await tx.plannerTask.updateMany({
      where: {
        userId,

        id: {
          in: changedTasks.map((task) => task.id),
        },
      },

      data: {
        status,
        completedAt: null,
      },
    });

    for (const task of changedTasks) {
      await this.synchronizeReminders(
        tx,
        userId,
        task.id,
        task.reminderMinutes,
        remindersEnabled,
      );
    }

    return tasks.map((task) => task.id);
  }

  // Bulk delete

  private async deleteTasks(
    tx: Prisma.TransactionClient,
    userId: string,
    tasks: PlannerTaskRecord[],
  ): Promise<string[]> {
    for (const task of tasks) {
      assertPlannerTaskRemovable(task.status);
    }

    for (const task of tasks) {
      if (!task.recurrenceId || !task.occurrenceDate) {
        continue;
      }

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

    const ids = tasks.map((task) => task.id);

    await tx.plannerTask.deleteMany({
      where: {
        userId,

        id: {
          in: ids,
        },
      },
    });

    await this.reorderDates(
      tx,
      userId,
      tasks.map((task) => task.scheduledDate),
    );

    return ids;
  }

  // Execute bulk operation

  async execute(userId: string, dto: PlannerBulkActionDto) {
    const taskIds = [...new Set(dto.taskIds)];

    if (!taskIds.length || taskIds.length > MAX_PLANNER_BULK_TASKS) {
      throw new BadRequestException('Invalid number of planner tasks.');
    }

    const requiresTargetDate =
      dto.action === PlannerBulkAction.MOVE ||
      dto.action === PlannerBulkAction.DUPLICATE;

    if (requiresTargetDate && !dto.targetDate) {
      throw new BadRequestException('Target date is required.');
    }

    const targetDate =
      requiresTargetDate && dto.targetDate
        ? parsePlannerDate(dto.targetDate)
        : null;

    return this.runTransaction(async (tx) => {
      const tasks = await this.findTasks(tx, userId, taskIds);

      const settings = await this.settings.getSettings(userId, tx);

      if (targetDate) {
        await this.occurrences.generate(
          tx,
          userId,
          targetDate,
          addPlannerDays(targetDate, 1),
        );
      }

      let affectedIds: string[];

      switch (dto.action) {
        case PlannerBulkAction.MOVE:
          affectedIds = await this.moveTasks(
            tx,
            userId,
            tasks,
            targetDate!,
            settings.remindersEnabled,
          );
          break;

        case PlannerBulkAction.DUPLICATE:
          affectedIds = await this.duplicateTasks(
            tx,
            userId,
            tasks,
            targetDate!,
            settings.remindersEnabled,
          );
          break;

        case PlannerBulkAction.SKIP:
          affectedIds = await this.changeStatus(
            tx,
            userId,
            tasks,
            PlannerTaskStatus.SKIPPED,
            settings.remindersEnabled,
          );
          break;

        case PlannerBulkAction.RESTORE:
          affectedIds = await this.changeStatus(
            tx,
            userId,
            tasks,
            PlannerTaskStatus.PENDING,
            settings.remindersEnabled,
          );
          break;

        case PlannerBulkAction.DELETE:
          affectedIds = await this.deleteTasks(tx, userId, tasks);

          return {
            action: dto.action,
            total: affectedIds.length,
            affectedIds,
            items: [],
          };

        default:
          throw new BadRequestException('Unsupported bulk action.');
      }

      const updatedTasks = await this.findTasks(tx, userId, affectedIds);

      return {
        action: dto.action,
        total: affectedIds.length,
        affectedIds,
        items: updatedTasks.map(mapPlannerTask),
      };
    });
  }
}
