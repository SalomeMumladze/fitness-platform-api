import { Injectable, Logger } from '@nestjs/common';

import { Cron, CronExpression } from '@nestjs/schedule';

import {
  PlannerReminderStatus,
  PlannerTaskStatus,
  PlannerTaskType,
  TrainingProgramEnrollmentStatus,
} from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class PlannerReminderProcessorService {
  private readonly logger = new Logger(PlannerReminderProcessorService.name);

  private isProcessing = false;

  constructor(private readonly prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async processDueReminders(): Promise<void> {
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;

    try {
      const now = new Date();

      const reminders = await this.prisma.plannerReminder.findMany({
        where: {
          status: PlannerReminderStatus.PENDING,

          scheduledAt: {
            lte: now,
          },
        },

        orderBy: [{ scheduledAt: 'asc' }, { id: 'asc' }],

        take: 200,

        select: {
          id: true,
        },
      });

      if (!reminders.length) {
        return;
      }

      const ids = reminders.map((reminder) => reminder.id);

      await this.prisma.plannerReminder.updateMany({
        where: {
          id: {
            in: ids,
          },

          status: PlannerReminderStatus.PENDING,

          scheduledAt: { lte: now },
          task: {
            OR: [
              {
                programEnrollment: {
                  is: {
                    status: { not: TrainingProgramEnrollmentStatus.ACTIVE },
                  },
                },
              },
              {
                status: {
                  not: PlannerTaskStatus.PENDING,
                },
              },
              {
                type: {
                  not: PlannerTaskType.WORKOUT,
                },
              },
              {
                user: {
                  plannerSettings: {
                    is: {
                      remindersEnabled: false,
                    },
                  },
                },
              },
            ],
          },
        },

        data: {
          status: PlannerReminderStatus.CANCELLED,
          lockedUntil: null,
        },
      });

      const result = await this.prisma.plannerReminder.updateMany({
        where: {
          id: {
            in: ids,
          },

          status: PlannerReminderStatus.PENDING,

          scheduledAt: {
            lte: now,
          },

          task: {
            type: PlannerTaskType.WORKOUT,
            status: PlannerTaskStatus.PENDING,
            OR: [
              { programEnrollmentId: null },
              {
                programEnrollment: {
                  is: { status: TrainingProgramEnrollmentStatus.ACTIVE },
                },
              },
            ],

            user: {
              OR: [
                {
                  plannerSettings: {
                    is: null,
                  },
                },
                {
                  plannerSettings: {
                    is: {
                      remindersEnabled: true,
                    },
                  },
                },
              ],
            },
          },
        },

        data: {
          status: PlannerReminderStatus.SENT,
          sentAt: now,
          lastAttemptAt: now,

          attempts: {
            increment: 1,
          },

          lockedUntil: null,
        },
      });

      if (result.count > 0) {
        this.logger.log(`Published ${result.count} planner reminders.`);
      }
    } catch (error) {
      this.logger.error(
        'Failed to process planner reminders.',
        error instanceof Error ? error.stack : String(error),
      );
    } finally {
      this.isProcessing = false;
    }
  }
}
