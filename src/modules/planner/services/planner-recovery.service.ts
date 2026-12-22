import { Injectable } from '@nestjs/common';

import {
  WorkoutSessionStatus,
  WorkoutSetType,
} from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import { estimateMuscleRecovery } from '../utils/planner-recovery.utils';

import { PlannerReadinessService } from './planner-readiness.service';

@Injectable()
export class PlannerRecoveryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly readiness: PlannerReadinessService,
  ) {}

  async getRecovery(userId: string) {
    const now = new Date();

    const since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [muscles, sessions, readiness] = await Promise.all([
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

      this.prisma.workoutSession.findMany({
        where: {
          userId,
          deletedAt: null,

          status: WorkoutSessionStatus.COMPLETED,

          completedAt: {
            gte: since,
            lte: now,
          },
        },

        orderBy: {
          completedAt: 'desc',
        },

        select: {
          completedAt: true,

          exercises: {
            where: {
              sets: {
                some: {
                  isCompleted: true,

                  type: {
                    not: WorkoutSetType.WARMUP,
                  },
                },
              },
            },

            select: {
              exercise: {
                select: {
                  muscles: {
                    select: {
                      muscleId: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),

      this.readiness.getToday(userId),
    ]);

    const lastTraining = new Map<string, Date>();

    for (const session of sessions) {
      if (!session.completedAt) continue;

      for (const exercise of session.exercises) {
        for (const muscle of exercise.exercise?.muscles ?? []) {
          if (!lastTraining.has(muscle.muscleId)) {
            lastTraining.set(muscle.muscleId, session.completedAt);
          }
        }
      }
    }

    const items = muscles.map((muscle) => {
      const lastTrainedAt = lastTraining.get(muscle.id) ?? null;

      const recovery = estimateMuscleRecovery(lastTrainedAt, now);

      return {
        muscleId: muscle.id,
        slug: muscle.slug,
        parentId: muscle.parentId,

        name:
          muscle.translations.find((item) => item.language === 'EN')?.name ??
          muscle.slug,

        translations: muscle.translations,

        lastTrainedAt,

        ...recovery,
      };
    });

    const recovering = items.filter((item) => item.status === 'RECOVERING');

    const estimatedReady = items.filter(
      (item) => item.status === 'ESTIMATED_READY',
    );

    const unknown = items.filter((item) => item.status === 'UNKNOWN');

    return {
      generatedAt: now,

      model: 'TIME_BASED_ESTIMATE',

      recoveryWindowHours: 48,
      historyWindowDays: 30,

      isEstimate: true,

      readiness,

      summary: {
        totalMuscles: items.length,

        recovering: recovering.length,

        estimatedReady: estimatedReady.length,

        unknown: unknown.length,
      },

      items,
    };
  }
}
