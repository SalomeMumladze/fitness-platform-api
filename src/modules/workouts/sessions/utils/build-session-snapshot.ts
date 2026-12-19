import type { Prisma } from '../../../../generated/prisma/client';
import type { Language } from '../../../../generated/prisma/enums';

import type { RoutineRecord } from '../../routines/mappers/routine.mapper';

export function buildSessionSnapshot(
  routine: RoutineRecord,
  language: Language,
): Prisma.WorkoutSessionExerciseUncheckedCreateWithoutSessionInput[] {
  return routine.exercises.map((item) => {
    const { exercise } = item;

    const translation =
      exercise.translations.find(
        (translation) => translation.language === language,
      ) ??
      exercise.translations.find(
        (translation) => translation.language === 'EN',
      );

    return {
      exerciseId: exercise.id,
      exerciseName: translation?.name ?? exercise.slug,
      exerciseSlug: exercise.slug,

      trackingType: item.trackingType,
      sortOrder: item.sortOrder,
      restSeconds: item.restSeconds,
      notes: item.notes,

      sets: {
        create: item.sets.map((set) => ({
          sortOrder: set.sortOrder,
          type: set.type,

          plannedWeight: set.weight,
          plannedReps: set.reps,
          plannedMaxReps: set.maxReps,
          plannedDurationSeconds: set.durationSeconds,
          plannedDistanceMeters: set.distanceMeters,

          weight: null,
          reps: null,
          durationSeconds: null,
          distanceMeters: null,

          isCompleted: false,
          completedAt: null,
        })),
      },
    };
  });
}