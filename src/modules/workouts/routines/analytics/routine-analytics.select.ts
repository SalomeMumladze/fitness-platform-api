import type { Prisma } from '../../../../generated/prisma/client';

export const routineAnalyticsSelect = {
  id: true,
  name: true,
  completedAt: true,
  durationSeconds: true,

  exercises: {
    where: {
      sets: {
        some: {
          isCompleted: true,
        },
      },
    },

    select: {
      exerciseId: true,
      exerciseName: true,
      trackingType: true,

      sets: {
        where: {
          isCompleted: true,
        },

        select: {
          weight: true,
          reps: true,
          durationSeconds: true,
          distanceMeters: true,
        },
      },
    },
  },
} satisfies Prisma.WorkoutSessionSelect;

export type RoutineAnalyticsRecord = Prisma.WorkoutSessionGetPayload<{
  select: typeof routineAnalyticsSelect;
}>;
