import type { CreateRoutineDto } from '../dto/create-routine.dto';
import type { RoutineRecord } from '../mappers/routine.mapper';

export function mapRoutineToCreate(
  routine: RoutineRecord,
): CreateRoutineDto {
  const suffix = ' (Copy)';

  return {
    name: `${routine.name.slice(0, 100 - suffix.length)}${suffix}`,
    description: routine.description ?? undefined,

    exercises: routine.exercises.map((exercise) => ({
      exerciseId: exercise.exerciseId,
      trackingType: exercise.trackingType,
      sortOrder: exercise.sortOrder,
      restSeconds: exercise.restSeconds,
      notes: exercise.notes ?? undefined,

      sets: exercise.sets.map((set) => ({
        sortOrder: set.sortOrder,
        type: set.type,
        weight: set.weight?.toNumber(),
        reps: set.reps ?? undefined,
        maxReps: set.maxReps ?? undefined,
        durationSeconds: set.durationSeconds ?? undefined,
        distanceMeters: set.distanceMeters?.toNumber(),
      })),
    })),
  };
}