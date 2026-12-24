import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotificationsService } from '../../notifications/services/notifications.service';

@Injectable()
export class PlannerReminderProcessorService {
  private processing = false;

  private readonly logger = new Logger(PlannerReminderProcessorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  @Cron('*/10 * * * * *')
  async processDueReminders(): Promise<void> {
    if (this.processing) {
      return;
    }

    this.processing = true;

    try {
      const now = new Date();

      const reminders = await this.prisma.plannerReminder.findMany({
        where: {
          status: 'PENDING',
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

      for (const { id } of reminders) {
        try {
          const notification = await this.prisma.$transaction(async (tx) => {
            const reminder = await tx.plannerReminder.findUnique({
              where: { id },
              include: {
                task: {
                  include: {
                    user: {
                      include: {
                        plannerSettings: true,
                      },
                    },
                    programEnrollment: true,
                  },
                },
              },
            });

            if (
              !reminder ||
              reminder.status !== 'PENDING' ||
              reminder.scheduledAt > now
            ) {
              return null;
            }

            const task = reminder.task;

            const eligible =
              task.type === 'WORKOUT' &&
              task.status === 'PENDING' &&
              task.user.isActive &&
              task.user.plannerSettings?.remindersEnabled !== false &&
              (!task.programEnrollment ||
                task.programEnrollment.status === 'ACTIVE');

            const claim = await tx.plannerReminder.updateMany({
              where: {
                id,
                status: 'PENDING',
                scheduledAt: reminder.scheduledAt,
              },
              data: eligible
                ? {
                    status: 'SENT',
                    sentAt: now,
                    lastAttemptAt: now,
                    attempts: {
                      increment: 1,
                    },
                    lockedUntil: null,
                  }
                : {
                    status: 'CANCELLED',
                    lockedUntil: null,
                  },
            });

            if (!claim.count || !eligible) {
              return null;
            }

            return this.notifications.createInTransaction(tx, {
              userId: task.userId,
              category: 'WORKOUT',
              type: 'WORKOUT_REMINDER',
              title: 'Workout reminder',
              message:
                reminder.minutesBefore === 0
                  ? `It's time for ${task.title}.`
                  : `${task.title} is scheduled for ${task.scheduledTime ?? ''}.`,
              actionType: 'OPEN_PLANNER',
              actionData: {
                taskId: task.id,
                date: task.scheduledDate.toISOString().slice(0, 10),
              },
              sourceType: 'PLANNER_REMINDER',
              sourceId: reminder.id,
              deduplicationKey: `planner:${reminder.id}:${reminder.scheduledAt.toISOString()}`,
              translations: [
                {
                  language: 'KA',
                  title: 'ვარჯიშის შეხსენება',
                  message:
                    reminder.minutesBefore === 0
                      ? `ვარჯიშის დროა: ${task.title}.`
                      : `${task.title} დაგეგმილია ${task.scheduledTime ?? ''}-ზე.`,
                },
              ],
            });
          });

          if (notification) {
            await this.notifications.publishCreated(
              notification.userId,
              notification.id,
            );
          }
        } catch (error) {
          this.logger.error(`Reminder ${id} failed: ${String(error)}`);
        }
      }
    } catch (error) {
      this.logger.error(
        'Failed to process planner reminders.',
        error instanceof Error ? error.stack : String(error),
      );
    } finally {
      this.processing = false;
    }
  }
}
