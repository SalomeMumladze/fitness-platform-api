import type { Prisma } from '../../../../generated/prisma/client';

import type { RoutineExerciseDto } from '../dto/routine-exercise.dto';

export function buildRoutineExercises(
  exercises: RoutineExerciseDto[],
): Prisma.RoutineExerciseUncheckedCreateWithoutRoutineInput[] {
  return exercises.map((exercise) => ({
    exerciseId: exercise.exerciseId,
    trackingType: exercise.trackingType,
    sortOrder: exercise.sortOrder,
    restSeconds: exercise.restSeconds ?? 90,
    notes: exercise.notes?.trim() || null,

    sets: {
      create: exercise.sets.map((set) => ({
        sortOrder: set.sortOrder,
        type: set.type ?? 'NORMAL',
        weight: set.weight ?? null,
        reps: set.reps ?? null,
        maxReps: set.maxReps ?? null,
        durationSeconds: set.durationSeconds ?? null,
        distanceMeters: set.distanceMeters ?? null,
      })),
    },
  }));
}
