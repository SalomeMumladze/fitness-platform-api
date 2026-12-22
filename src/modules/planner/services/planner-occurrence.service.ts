import { ConflictException, Injectable } from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';

import {
  PlannerTaskStatus,
  PlannerTaskType,
} from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import { MAX_PLANNER_TASKS_PER_DAY } from '../constants/planner.constants';

import { formatPlannerDate } from '../utils/planner-date.utils';

import { generateRecurrenceDates } from '../utils/planner-recurrence.utils';

@Injectable()
export class PlannerOccurrenceService {
  constructor(private readonly prisma: PrismaService) {}

  async synchronize(userId: string, from: Date, to: Date): Promise<void> {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await this.prisma.$transaction(
          async (tx) => {
            await this.generate(tx, userId, from, to);
          },
          {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
            timeout: 30000,
          },
        );

        return;
      } catch (error) {
        const retryable =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          ['P2034', 'P2002'].includes(error.code);

        if (!retryable) {
          throw error;
        }

        if (attempt === 2) {
          throw new ConflictException(
            'Planner synchronization failed. Please retry.',
          );
        }
      }
    }
  }

  async generate(
    tx: Prisma.TransactionClient,
    userId: string,
    from: Date,
    to: Date,
  ): Promise<void> {
    const recurrences = await tx.plannerRecurrence.findMany({
      where: {
        userId,
        isActive: true,
        type: PlannerTaskType.WORKOUT,

        startDate: {
          lt: to,
        },

        OR: [
          { endDate: null },
          {
            endDate: {
              gte: from,
            },
          },
        ],
      },

      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],

      include: {
        routine: {
          select: {
            id: true,
            userId: true,
            name: true,
            deletedAt: true,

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
        },

        exceptions: {
          where: {
            occurrenceDate: {
              gte: from,
              lt: to,
            },
          },
          select: {
            occurrenceDate: true,
          },
        },

        tasks: {
          where: {
            occurrenceDate: {
              gte: from,
              lt: to,
            },
          },
          select: {
            occurrenceDate: true,
          },
        },
      },
    });

    if (!recurrences.length) {
      return;
    }

    const dayTasks = await tx.plannerTask.groupBy({
      by: ['scheduledDate'],

      where: {
        userId,
        scheduledDate: {
          gte: from,
          lt: to,
        },
      },

      _count: {
        _all: true,
      },

      _max: {
        sortOrder: true,
      },
    });

    const dayState = new Map(
      dayTasks.map((day) => [
        formatPlannerDate(day.scheduledDate),
        {
          count: day._count._all,
          nextOrder: (day._max.sortOrder ?? -1) + 1,
        },
      ]),
    );

    const pendingTasks: Prisma.PlannerTaskCreateManyInput[] = [];

    for (const recurrence of recurrences) {
      const routine = recurrence.routine;

      if (!routine || routine.userId !== userId || routine.deletedAt !== null) {
        continue;
      }

      const hasUnavailableExercises = routine.exercises.some(
        ({ exercise }) =>
          !exercise.isActive ||
          exercise.deletedAt !== null ||
          (exercise.ownerId !== null && exercise.ownerId !== userId),
      );

      if (hasUnavailableExercises) {
        continue;
      }

      const existingDates = new Set(
        recurrence.tasks.flatMap((task) =>
          task.occurrenceDate ? [formatPlannerDate(task.occurrenceDate)] : [],
        ),
      );

      const excludedDates = new Set(
        recurrence.exceptions.map((exception) =>
          formatPlannerDate(exception.occurrenceDate),
        ),
      );

      const dates = generateRecurrenceDates(recurrence, from, to);

      for (const date of dates) {
        const dateKey = formatPlannerDate(date);

        if (existingDates.has(dateKey) || excludedDates.has(dateKey)) {
          continue;
        }

        const state = dayState.get(dateKey) ?? {
          count: 0,
          nextOrder: 0,
        };

        if (state.count >= MAX_PLANNER_TASKS_PER_DAY) {
          continue;
        }

        pendingTasks.push({
          userId,

          type: PlannerTaskType.WORKOUT,
          status: PlannerTaskStatus.PENDING,

          title: routine.name,
          description: recurrence.description,

          routineId: routine.id,
          recurrenceId: recurrence.id,

          occurrenceDate: date,
          scheduledDate: date,

          sortOrder: state.nextOrder,
        });

        dayState.set(dateKey, {
          count: state.count + 1,
          nextOrder: state.nextOrder + 1,
        });
      }
    }

    if (pendingTasks.length) {
      await tx.plannerTask.createMany({
        data: pendingTasks,
      });
    }
  }
}
