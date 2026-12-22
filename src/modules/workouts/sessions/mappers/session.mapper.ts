import type { Prisma } from '../../../../generated/prisma/client';

export const sessionSelect = {
  id: true,
  routineId: true,
  routineName: true,
  name: true,
  notes: true,
  status: true,
  plannerTaskId: true,
  startedAt: true,
  completedAt: true,
  cancelledAt: true,
  durationSeconds: true,
  createdAt: true,
  updatedAt: true,

  exercises: {
    orderBy: { sortOrder: 'asc' },

    select: {
      id: true,
      exerciseId: true,
      exerciseName: true,
      exerciseSlug: true,
      trackingType: true,
      sortOrder: true,
      restSeconds: true,
      notes: true,

      sets: {
        orderBy: { sortOrder: 'asc' },

        select: {
          id: true,
          sortOrder: true,
          type: true,

          plannedWeight: true,
          plannedReps: true,
          plannedMaxReps: true,
          plannedDurationSeconds: true,
          plannedDistanceMeters: true,

          weight: true,
          reps: true,
          durationSeconds: true,
          distanceMeters: true,

          isCompleted: true,
          completedAt: true,
        },
      },
    },
  },
} satisfies Prisma.WorkoutSessionSelect;

export type SessionRecord = Prisma.WorkoutSessionGetPayload<{
  select: typeof sessionSelect;
}>;

export function mapSession(session: SessionRecord) {
  const exercises = session.exercises.map((exercise) => ({
    ...exercise,

    sets: exercise.sets.map((set) => ({
      ...set,

      plannedWeight: set.plannedWeight?.toNumber() ?? null,
      plannedDistanceMeters: set.plannedDistanceMeters?.toNumber() ?? null,

      weight: set.weight?.toNumber() ?? null,
      distanceMeters: set.distanceMeters?.toNumber() ?? null,
    })),
  }));

  const sets = exercises.flatMap((exercise) => exercise.sets);

  const completedSetCount = sets.filter((set) => set.isCompleted).length;

  return {
    ...session,
    exercises,

    exerciseCount: exercises.length,
    setCount: sets.length,
    completedSetCount,
  };
}

export type SessionResponse = ReturnType<typeof mapSession>;
