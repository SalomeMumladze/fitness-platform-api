import { Language, Prisma } from 'src/generated/prisma/client';

// Select only fields required by the exercise list.
export const exerciseListSelect = (language: Language) =>
  ({
    id: true,
    slug: true,
    ownerId: true,
    isActive: true,
    difficulty: true,
    trackingType: true,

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
      orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }, { id: 'asc' }],
      select: {
        type: true,
        url: true,
        thumbnailUrl: true,
      },
    },
  }) satisfies Prisma.ExerciseSelect;

type ExerciseListRecord = Prisma.ExerciseGetPayload<{
  select: ReturnType<typeof exerciseListSelect>;
}>;

// Resolve standalone images and existing video thumbnails.
const resolveExerciseMedia = (media: ExerciseListRecord['media']) => {
  const image = media.find((item) => item.type === 'IMAGE');
  const video = media.find((item) => item.type === 'VIDEO');

  const fallbackThumbnail =
    media
      .map(
        (item) =>
          item.thumbnailUrl ?? (item.type !== 'VIDEO' ? item.url : null),
      )
      .find(Boolean) ?? null;

  return {
    thumbnailUrl: image?.url ?? fallbackThumbnail,
    videoUrl: video?.url ?? null,
  };
};

// Convert a database record into a flat API response.
export const mapExerciseListItem = (exercise: ExerciseListRecord) => {
  const media = resolveExerciseMedia(exercise.media);

  return {
    id: exercise.id,
    slug: exercise.slug,
    name: exercise.translations[0]?.name ?? exercise.slug,
    difficulty: exercise.difficulty,
    trackingType: exercise.trackingType,
    ownerId: exercise.ownerId,
    isActive: exercise.isActive,
    thumbnailUrl: media.thumbnailUrl,
    videoUrl: media.videoUrl,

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
