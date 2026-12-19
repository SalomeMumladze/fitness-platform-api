import type { Prisma } from '../../../../generated/prisma/client';

export const exerciseHistorySelect = {
  id: true,
  exerciseId: true,
  exerciseName: true,
  exerciseSlug: true,
  trackingType: true,
  notes: true,
  restSeconds: true,
  sortOrder: true,

  session: {
    select: {
      id: true,
      name: true,
      routineId: true,
      routineName: true,
      startedAt: true,
      completedAt: true,
      durationSeconds: true,
    },
  },

  sets: {
    where: {
      isCompleted: true,
    },

    orderBy: {
      sortOrder: 'asc',
    },

    select: {
      id: true,
      sortOrder: true,
      type: true,
      weight: true,
      reps: true,
      durationSeconds: true,
      distanceMeters: true,
      completedAt: true,
    },
  },
} satisfies Prisma.WorkoutSessionExerciseSelect;

export type ExerciseHistoryRecord = Prisma.WorkoutSessionExerciseGetPayload<{
  select: typeof exerciseHistorySelect;
}>;

export function mapExerciseHistory(record: ExerciseHistoryRecord) {
  const sets = record.sets.map((set) => ({
    ...set,
    weight: set.weight?.toNumber() ?? null,
    distanceMeters: set.distanceMeters?.toNumber() ?? null,
  }));

  const supportsVolume =
    record.trackingType === 'WEIGHT_REPS' ||
    record.trackingType === 'WEIGHTED_BODYWEIGHT';

  const totalVolume = supportsVolume
    ? sets.reduce(
        (total, set) => total + (set.weight ?? 0) * (set.reps ?? 0),
        0,
      )
    : null;

  return {
    id: record.id,
    exerciseId: record.exerciseId,
    exerciseName: record.exerciseName,
    exerciseSlug: record.exerciseSlug,

    trackingType: record.trackingType,
    sortOrder: record.sortOrder,
    notes: record.notes,
    restSeconds: record.restSeconds,

    session: record.session,

    completedSetCount: sets.length,

    totalReps: sets.reduce((total, set) => total + (set.reps ?? 0), 0),

    totalVolume: totalVolume === null ? null : Number(totalVolume.toFixed(3)),

    sets,
  };
}

export type ExerciseHistoryResponse = ReturnType<typeof mapExerciseHistory>;
