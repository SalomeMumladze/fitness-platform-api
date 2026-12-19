import type { Prisma } from '../../../../generated/prisma/client';

import type { ExerciseStatisticsRecord } from '../types/exercise-statistics.types';

export const exerciseStatisticsSelect = {
  id: true,
  trackingType: true,

  session: {
    select: {
      id: true,
      completedAt: true,
    },
  },

  sets: {
    where: {
      isCompleted: true,
    },

    select: {
      id: true,
      weight: true,
      reps: true,
      durationSeconds: true,
      distanceMeters: true,
    },
  },
} satisfies Prisma.WorkoutSessionExerciseSelect;

type ExerciseStatisticsPayload = Prisma.WorkoutSessionExerciseGetPayload<{
  select: typeof exerciseStatisticsSelect;
}>;

export function mapExerciseStatisticsRecord(
  record: ExerciseStatisticsPayload,
): ExerciseStatisticsRecord {
  return {
    id: record.id,
    trackingType: record.trackingType,
    session: record.session,

    sets: record.sets.map((set) => ({
      ...set,

      weight: set.weight?.toNumber() ?? null,

      distanceMeters: set.distanceMeters?.toNumber() ?? null,
    })),
  };
}
