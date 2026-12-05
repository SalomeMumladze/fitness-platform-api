import { Language, Prisma } from '../../generated/prisma/client';

// Select only fields required by the exercise list.
export const exerciseListSelect = (language: Language) =>
  ({
    id: true,
    slug: true,
    difficulty: true,

    translations: {
      where: { language },
      select: { name: true },
    },

    category: {
      select: {
        slug: true,
        translations: {
          where: { language },
          select: { name: true },
        },
      },
    },

    muscles: {
      where: { role: 'PRIMARY' },
      select: {
        muscle: {
          select: {
            slug: true,
            translations: {
              where: { language },
              select: { name: true },
            },
          },
        },
      },
    },

    equipment: {
      select: {
        equipment: {
          select: {
            slug: true,
            translations: {
              where: { language },
              select: { name: true },
            },
          },
        },
      },
    },

    media: {
      where: {
        OR: [{ language: null }, { language }],
      },
      orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
      select: {
        type: true,
        url: true,
        thumbnailUrl: true,
      },
    },
  }) satisfies Prisma.ExerciseSelect;

// Infer the database result type from the select object.
type ExerciseListRecord = Prisma.ExerciseGetPayload<{
  select: ReturnType<typeof exerciseListSelect>;
}>;

// Convert a database record into a flat API response.
export const mapExerciseListItem = (exercise: ExerciseListRecord) => {
  const thumbnailUrl =
    exercise.media
      .map(
        (media) =>
          media.thumbnailUrl ?? (media.type !== 'VIDEO' ? media.url : null),
      )
      .find(Boolean) ?? null;

  return {
    id: exercise.id,
    slug: exercise.slug,
    name: exercise.translations[0]?.name ?? exercise.slug,
    difficulty: exercise.difficulty,
    thumbnailUrl,

    category: {
      slug: exercise.category.slug,
      name: exercise.category.translations[0]?.name ?? exercise.category.slug,
    },

    primaryMuscles: exercise.muscles.map(({ muscle }) => ({
      slug: muscle.slug,
      name: muscle.translations[0]?.name ?? muscle.slug,
    })),

    equipment: exercise.equipment.map(({ equipment }) => ({
      slug: equipment.slug,
      name: equipment.translations[0]?.name ?? equipment.slug,
    })),
  };
};
