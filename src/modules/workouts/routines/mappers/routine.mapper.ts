import type { Prisma } from '../../../../generated/prisma/client';
import type { Language } from '../../../../generated/prisma/enums';

export const routineSelect = {
  id: true,
  name: true,
  description: true,
  createdAt: true,
  updatedAt: true,

  exercises: {
    orderBy: { sortOrder: 'asc' },

    select: {
      id: true,
      exerciseId: true,
      trackingType: true,
      sortOrder: true,
      restSeconds: true,
      notes: true,

      exercise: {
        select: {
          id: true,
          slug: true,
          ownerId: true,
          isActive: true,
          deletedAt: true,

          translations: {
            select: {
              language: true,
              name: true,
            },
          },
          media: {
            orderBy: [
              { isPrimary: 'desc' },
              { sortOrder: 'asc' },
              { id: 'asc' },
            ],
            select: {
              type: true,
              url: true,
              thumbnailUrl: true,
              language: true,
            },
          },
        },
      },

      sets: {
        orderBy: { sortOrder: 'asc' },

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

export type RoutineRecord = Prisma.WorkoutRoutineGetPayload<{
  select: typeof routineSelect;
}>;

export function mapRoutine(routine: RoutineRecord, language: Language) {
  return {
    id: routine.id,
    name: routine.name,
    description: routine.description,
    createdAt: routine.createdAt,
    updatedAt: routine.updatedAt,

    exerciseCount: routine.exercises.length,

    setCount: routine.exercises.reduce(
      (total, exercise) => total + exercise.sets.length,
      0,
    ),

    exercises: routine.exercises.map((item) => {
      const { exercise } = item;

      const translation =
        exercise.translations.find((item) => item.language === language) ??
        exercise.translations.find((item) => item.language === 'EN');

      const media = exercise.media.filter(
        (item) => item.language === null || item.language === language,
      );

      const thumbnailUrl =
        media.find((item) => item.thumbnailUrl)?.thumbnailUrl ??
        media.find((item) => item.type === 'IMAGE')?.url ??
        null;

      return {
        id: item.id,
        exerciseId: item.exerciseId,
        trackingType: item.trackingType,
        sortOrder: item.sortOrder,
        restSeconds: item.restSeconds,
        notes: item.notes,

        exercise: {
          id: exercise.id,
          slug: exercise.slug,
          name: translation?.name ?? exercise.slug,
          isCustom: exercise.ownerId !== null,
          isAvailable: exercise.isActive && exercise.deletedAt === null,
          thumbnailUrl,
        },

        sets: item.sets.map((set) => ({
          id: set.id,
          sortOrder: set.sortOrder,
          type: set.type,
          weight: set.weight?.toNumber() ?? null,
          reps: set.reps,
          maxReps: set.maxReps,
          durationSeconds: set.durationSeconds,
          distanceMeters: set.distanceMeters?.toNumber() ?? null,
        })),
      };
    }),
  };
}

export type RoutineResponse = ReturnType<typeof mapRoutine>;
