import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';

import {
  PlannerReminderStatus,
  PlannerTaskStatus,
  PlannerTaskType,
} from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import {
  DEFAULT_PLANNER_TIMEZONE,
  MAX_PLANNER_REMINDERS,
  MAX_REMINDER_MINUTES,
} from '../constants/planner.constants';

import {
  resolvePlannerReminderAt,
} from '../utils/planner-time.utils';

interface SyncPlannerRemindersOptions {
  taskId: string;
  userId: string;
  reminderMinutes: number[];
  enabled?: boolean;
}

@Injectable()
export class PlannerReminderService {
  constructor(private readonly prisma: PrismaService) {}

  private normalizeMinutes(values: number[]): number[] {
    const minutes = [...new Set(values)].sort((a, b) => a - b);

    if (
      minutes.length > MAX_PLANNER_REMINDERS ||
      minutes.some(
        (value) =>
          !Number.isInteger(value) ||
          value < 0 ||
          value > MAX_REMINDER_MINUTES,
      )
    ) {
      throw new BadRequestException(
        'Invalid reminder configuration.',
      );
    }

    return minutes;
  }

  async getReminderMinutes(
    tx: Prisma.TransactionClient,
    userId: string,
    taskId: string,
  ): Promise<number[]> {
    const reminders = await tx.plannerReminder.findMany({
      where: {
        taskId,
        task: { userId },
        status: {
          not: PlannerReminderStatus.CANCELLED,
        },
      },

      select: {
        minutesBefore: true,
      },

      orderBy: {
        minutesBefore: 'asc',
      },
    });

    return reminders.map(
      (reminder) => reminder.minutesBefore,
    );
  }

  async synchronize(
    tx: Prisma.TransactionClient,
    options: SyncPlannerRemindersOptions,
  ): Promise<void> {
    const {
      taskId,
      userId,
      reminderMinutes,
      enabled = true,
    } = options;

    const minutes = this.normalizeMinutes(reminderMinutes);

    const task = await tx.plannerTask.findFirst({
      where: {
        id: taskId,
        userId,
      },

      select: {
        id: true,
        type: true,
        status: true,
        scheduledDate: true,
        scheduledTime: true,
        timezone: true,
      },
    });

    if (!task) {
      throw new NotFoundException(
        'Planner task not found.',
      );
    }

    const canSchedule =
      enabled &&
      task.type === PlannerTaskType.WORKOUT &&
      task.status === PlannerTaskStatus.PENDING &&
      Boolean(task.scheduledTime);

    if (!canSchedule || !task.scheduledTime) {
      await this.cancel(tx, userId, taskId);
      return;
    }

    const timezone =
      task.timezone ?? DEFAULT_PLANNER_TIMEZONE;

    const now = new Date();

    const existing = await tx.plannerReminder.findMany({
      where: {
        taskId,
        task: { userId },
      },
    });

    const existingByMinutes = new Map(
      existing.map((reminder) => [
        reminder.minutesBefore,
        reminder,
      ]),
    );

    await tx.plannerReminder.updateMany({
      where: {
        taskId,
        task: { userId },

        minutesBefore: {
          notIn: minutes,
        },

        status: {
          in: [
            PlannerReminderStatus.PENDING,
            PlannerReminderStatus.PROCESSING,
            PlannerReminderStatus.FAILED,
          ],
        },
      },

      data: {
        status: PlannerReminderStatus.CANCELLED,
        lockedUntil: null,
      },
    });

    for (const minutesBefore of minutes) {
      const scheduledAt = resolvePlannerReminderAt(
        task.scheduledDate,
        task.scheduledTime,
        timezone,
        minutesBefore,
      );

      const previous = existingByMinutes.get(
        minutesBefore,
      );

      const isSameSchedule =
        previous?.scheduledAt.getTime() ===
        scheduledAt.getTime();

      if (
        isSameSchedule &&
        previous?.status === PlannerReminderStatus.SENT
      ) {
        continue;
      }

      const status =
        scheduledAt.getTime() > now.getTime()
          ? PlannerReminderStatus.PENDING
          : PlannerReminderStatus.CANCELLED;

      if (
        isSameSchedule &&
        previous?.status === status
      ) {
        continue;
      }

      await tx.plannerReminder.upsert({
        where: {
          taskId_minutesBefore: {
            taskId,
            minutesBefore,
          },
        },

        create: {
          taskId,
          minutesBefore,
          scheduledAt,
          status,
        },

        update: {
          scheduledAt,
          status,
          attempts: 0,
          sentAt: null,
          readAt: null,
          lastAttemptAt: null,
          lockedUntil: null,
          lastError: null,
        },
      });
    }
  }

  async cancel(
    tx: Prisma.TransactionClient,
    userId: string,
    taskId: string,
  ): Promise<void> {
    await tx.plannerReminder.updateMany({
      where: {
        taskId,
        task: { userId },

        status: {
          in: [
            PlannerReminderStatus.PENDING,
            PlannerReminderStatus.PROCESSING,
            PlannerReminderStatus.FAILED,
          ],
        },
      },

      data: {
        status: PlannerReminderStatus.CANCELLED,
        lockedUntil: null,
      },
    });
  }

  async findNotifications(
    userId: string,
    unreadOnly = false,
  ) {
    const items =
      await this.prisma.plannerReminder.findMany({
        where: {
          task: { userId },

          status: PlannerReminderStatus.SENT,

          ...(unreadOnly
            ? { readAt: null }
            : {}),
        },

        orderBy: [
          { sentAt: 'desc' },
          { id: 'desc' },
        ],

        take: 100,

        select: {
          id: true,
          taskId: true,
          minutesBefore: true,
          scheduledAt: true,
          sentAt: true,
          readAt: true,

          task: {
            select: {
              id: true,
              title: true,
              scheduledDate: true,
              scheduledTime: true,
              timezone: true,
            },
          },
        },
      });

    const unreadCount =
      await this.prisma.plannerReminder.count({
        where: {
          task: { userId },
          status: PlannerReminderStatus.SENT,
          readAt: null,
        },
      });

    return {
      total: items.length,
      unreadCount,

      items: items.map((item) => ({
        ...item,

        title: 'Upcoming workout',

        message:
          item.minutesBefore === 0
            ? `${item.task.title} is scheduled to start now.`
            : `${item.task.title} starts in ${item.minutesBefore} minutes.`,

        task: {
          ...item.task,

          scheduledDate: item.task.scheduledDate
            .toISOString()
            .slice(0, 10),
        },
      })),
    };
  }

  async markAsRead(
    userId: string,
    id: string,
  ) {
    const result =
      await this.prisma.plannerReminder.updateMany({
        where: {
          id,
          task: { userId },
          status: PlannerReminderStatus.SENT,
          readAt: null,
        },

        data: {
          readAt: new Date(),
        },
      });

    if (!result.count) {
      const reminder =
        await this.prisma.plannerReminder.findFirst({
          where: {
            id,
            task: { userId },
            status: PlannerReminderStatus.SENT,
          },

          select: { id: true },
        });

      if (!reminder) {
        throw new NotFoundException(
          'Planner notification not found.',
        );
      }
    }

    return {
      id,
      isRead: true,
    };
  }

  async markAllAsRead(userId: string) {
    const result =
      await this.prisma.plannerReminder.updateMany({
        where: {
          task: { userId },
          status: PlannerReminderStatus.SENT,
          readAt: null,
        },

        data: {
          readAt: new Date(),
        },
      });

    return {
      updatedCount: result.count,
    };
  }
}