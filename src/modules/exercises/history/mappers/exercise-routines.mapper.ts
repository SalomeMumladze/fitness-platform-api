import type { Prisma } from '../../../../generated/prisma/client';

export function buildExerciseRoutinesSelect(
  exerciseId: string,
) {
  return {
    id: true,
    name: true,
    description: true,
    createdAt: true,
    updatedAt: true,

    exercises: {
      where: {
        exerciseId,
      },

      orderBy: {
        sortOrder: 'asc',
      },

      select: {
        id: true,
        trackingType: true,
        sortOrder: true,
        restSeconds: true,
        notes: true,

        sets: {
          orderBy: {
            sortOrder: 'asc',
          },

          select: {
            id: true,
            sortOrder: true,
            type: true,
            weight: true,
            reps: true,
            maxReps: true,
            durationSeconds: true,
            distanceMeters: true,
          },
        },
      },
    },
  } satisfies Prisma.WorkoutRoutineSelect;
}

export type ExerciseRoutineRecord =
  Prisma.WorkoutRoutineGetPayload<{
    select: ReturnType<typeof buildExerciseRoutinesSelect>;
  }>;

export function mapExerciseRoutine(
  routine: ExerciseRoutineRecord,
) {
  return {
    id: routine.id,
    name: routine.name,
    description: routine.description,
    createdAt: routine.createdAt,
    updatedAt: routine.updatedAt,

    occurrenceCount: routine.exercises.length,

    setCount: routine.exercises.reduce(
      (total, exercise) =>
        total + exercise.sets.length,
      0,
    ),

    exercises: routine.exercises.map((exercise) => ({
      ...exercise,

      sets: exercise.sets.map((set) => ({
        ...set,
        weight: set.weight?.toNumber() ?? null,
        distanceMeters:
          set.distanceMeters?.toNumber() ?? null,
      })),
    })),
  };
}

export type ExerciseRoutineResponse = ReturnType<
  typeof mapExerciseRoutine
>;