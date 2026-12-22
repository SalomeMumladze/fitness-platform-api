import { Injectable } from '@nestjs/common';
import { DateTime } from 'luxon';

import {
  ExerciseMuscleRole,
  PlannerTaskStatus,
  PlannerTaskType,
  WorkoutSessionStatus,
  WorkoutSetType,
} from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import { PlannerQueryDto } from '../dto/planner-query.dto';

import { resolvePlannerAnalyticsRange } from '../utils/planner-analytics.utils';

import { addPlannerDays, formatPlannerDate } from '../utils/planner-date.utils';

import { PlannerSettingsService } from './planner-settings.service';
import { PlannerOccurrenceService } from './planner-occurrence.service';

interface MuscleLoadItem {
  muscleId: string;
  slug: string;
  parentId: string | null;
  name: string;
  translations: {
    language: string;
    name: string;
  }[];

  plannedPrimarySets: number;
  plannedSecondarySets: number;

  completedPrimarySets: number;
  completedSecondarySets: number;

  exerciseCount: number;

  lastTrainedAt: Date | null;
}

@Injectable()
export class PlannerMuscleLoadService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: PlannerSettingsService,
    private readonly occurrences: PlannerOccurrenceService,
  ) {}

  async getMuscleLoad(userId: string, query: PlannerQueryDto) {
    const { start, end } = resolvePlannerAnalyticsRange(query.from, query.to);

    const settings = await this.settings.getSettings(userId);

    const from = DateTime.fromISO(query.from, { zone: settings.timezone })
      .startOf('day')
      .toJSDate();

    const to = DateTime.fromISO(query.to, { zone: settings.timezone })
      .startOf('day')
      .toJSDate();

    let cursor = start;

    while (cursor < end) {
      const chunkEnd = new Date(
        Math.min(addPlannerDays(cursor, 42).getTime(), end.getTime()),
      );

      await this.occurrences.synchronize(userId, cursor, chunkEnd);

      cursor = chunkEnd;
    }

    const [muscles, tasks, sessions] = await Promise.all([
      this.prisma.muscle.findMany({
        select: {
          id: true,
          slug: true,
          parentId: true,

          translations: {
            select: {
              language: true,
              name: true,
            },
          },
        },
      }),

      this.prisma.plannerTask.findMany({
        where: {
          userId,
          type: PlannerTaskType.WORKOUT,

          status: {
            not: PlannerTaskStatus.SKIPPED,
          },

          scheduledDate: {
            gte: start,
            lt: end,
          },
        },

        select: {
          id: true,

          routine: {
            select: {
              exercises: {
                select: {
                  exerciseId: true,

                  exercise: {
                    select: {
                      muscles: {
                        select: {
                          muscleId: true,
                          role: true,
                        },
                      },
                    },
                  },

                  sets: {
                    where: {
                      type: {
                        not: WorkoutSetType.WARMUP,
                      },
                    },

                    select: {
                      id: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),

      this.prisma.workoutSession.findMany({
        where: {
          userId,
          deletedAt: null,

          status: WorkoutSessionStatus.COMPLETED,

          completedAt: {
            gte: from,
            lt: to,
          },
        },

        select: {
          id: true,
          completedAt: true,

          exercises: {
            select: {
              exerciseId: true,

              exercise: {
                select: {
                  muscles: {
                    select: {
                      muscleId: true,
                      role: true,
                    },
                  },
                },
              },

              sets: {
                where: {
                  isCompleted: true,

                  type: {
                    not: WorkoutSetType.WARMUP,
                  },
                },

                select: {
                  id: true,
                },
              },
            },
          },
        },
      }),
    ]);

    const items = new Map<string, MuscleLoadItem>();

    const exerciseIds = new Map<string, Set<string>>();

    for (const muscle of muscles) {
      items.set(muscle.id, {
        muscleId: muscle.id,
        slug: muscle.slug,
        parentId: muscle.parentId,

        name:
          muscle.translations.find((item) => item.language === 'EN')?.name ??
          muscle.slug,

        translations: muscle.translations,

        plannedPrimarySets: 0,
        plannedSecondarySets: 0,

        completedPrimarySets: 0,
        completedSecondarySets: 0,

        exerciseCount: 0,
        lastTrainedAt: null,
      });
    }

    const registerExercise = (muscleId: string, exerciseId: string | null) => {
      if (!exerciseId) return;

      const ids = exerciseIds.get(muscleId) ?? new Set<string>();

      ids.add(exerciseId);

      exerciseIds.set(muscleId, ids);
    };

    // Planned muscle load

    for (const task of tasks) {
      for (const exercise of task.routine?.exercises ?? []) {
        const setCount = exercise.sets.length;

        if (!setCount) continue;

        for (const relation of exercise.exercise.muscles) {
          const item = items.get(relation.muscleId);

          if (!item) continue;

          if (relation.role === ExerciseMuscleRole.PRIMARY) {
            item.plannedPrimarySets += setCount;
          } else {
            item.plannedSecondarySets += setCount;
          }

          registerExercise(relation.muscleId, exercise.exerciseId);
        }
      }
    }

    // Completed muscle load

    for (const session of sessions) {
      for (const exercise of session.exercises) {
        const setCount = exercise.sets.length;

        if (!setCount) continue;

        for (const relation of exercise.exercise?.muscles ?? []) {
          const item = items.get(relation.muscleId);

          if (!item) continue;

          if (relation.role === ExerciseMuscleRole.PRIMARY) {
            item.completedPrimarySets += setCount;
          } else {
            item.completedSecondarySets += setCount;
          }

          if (
            session.completedAt &&
            (!item.lastTrainedAt || session.completedAt > item.lastTrainedAt)
          ) {
            item.lastTrainedAt = session.completedAt;
          }

          registerExercise(relation.muscleId, exercise.exerciseId);
        }
      }
    }

    const result = [...items.values()]
      .map((item) => {
        const plannedLoad =
          item.plannedPrimarySets + item.plannedSecondarySets * 0.5;

        const completedLoad =
          item.completedPrimarySets + item.completedSecondarySets * 0.5;

        return {
          ...item,

          exerciseCount: exerciseIds.get(item.muscleId)?.size ?? 0,

          plannedLoad,
          completedLoad,
        };
      })
      .sort(
        (a, b) =>
          b.completedLoad - a.completedLoad ||
          b.plannedLoad - a.plannedLoad ||
          a.slug.localeCompare(b.slug),
      );

    const maxPlannedLoad = Math.max(
      0,
      ...result.map((item) => item.plannedLoad),
    );

    const maxCompletedLoad = Math.max(
      0,
      ...result.map((item) => item.completedLoad),
    );

    return {
      from: formatPlannerDate(start),
      to: formatPlannerDate(end),

      timezone: settings.timezone,

      totalMuscles: result.length,

      plannedMuscles: result.filter((item) => item.plannedLoad > 0).length,

      trainedMuscles: result.filter((item) => item.completedLoad > 0).length,

      items: result.map((item) => ({
        ...item,

        plannedIntensity:
          maxPlannedLoad > 0
            ? Math.round((item.plannedLoad / maxPlannedLoad) * 100)
            : 0,

        completedIntensity:
          maxCompletedLoad > 0
            ? Math.round((item.completedLoad / maxCompletedLoad) * 100)
            : 0,
      })),
    };
  }
}
