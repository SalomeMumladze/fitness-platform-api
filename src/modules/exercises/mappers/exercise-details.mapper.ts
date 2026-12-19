import { Language, Prisma } from 'src/generated/prisma/client';

import type { ExerciseDetailsDto } from '../dto/exercise-details.dto';

// Select all fields required by the exercise details page.
export const exerciseDetailsSelect = (language: Language) =>
  ({
    id: true,
    slug: true,
    ownerId: true,
    isActive: true,
    difficulty: true,
    trackingType: true,
    mechanic: true,
    force: true,
    locations: true,

    // Select localized exercise content.
    translations: {
      where: { language },
      select: {
        name: true,
        description: true,
        instructions: true,
        tips: true,
        commonMistakes: true,
        safetyNotes: true,
      },
    },

    // Select localized category information.
    category: {
      select: {
        id: true,
        slug: true,
        imageUrl: true,
        translations: {
          where: { language },
          select: {
            name: true,
            description: true,
          },
        },
      },
    },

    // Select primary and secondary muscles.
    muscles: {
      select: {
        role: true,

        muscle: {
          select: {
            id: true,
            slug: true,
            imageUrl: true,

            parent: {
              select: {
                slug: true,
              },
            },

            translations: {
              where: { language },
              select: { name: true },
            },
          },
        },
      },
    },

    // Select required exercise equipment.
    equipment: {
      select: {
        equipment: {
          select: {
            id: true,
            slug: true,
            imageUrl: true,
            translations: {
              where: { language },
              select: { name: true },
            },
          },
        },
      },
    },

    // Select language-specific and language-independent media.
    media: {
      where: {
        OR: [{ language: null }, { language }],
      },
      orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        type: true,
        url: true,
        thumbnailUrl: true,
        duration: true,
        language: true,
        sortOrder: true,
        isPrimary: true,
      },
    },
  }) satisfies Prisma.ExerciseSelect;

// Infer the selected Prisma record type.
type ExerciseDetailsRecord = Prisma.ExerciseGetPayload<{
  select: ReturnType<typeof exerciseDetailsSelect>;
}>;

// Transform the database record into the API response.
export const mapExerciseDetails = (
  exercise: ExerciseDetailsRecord,
): ExerciseDetailsDto => {
  const translation = exercise.translations[0];
  const categoryTranslation = exercise.category.translations[0];

  return {
    id: exercise.id,
    slug: exercise.slug,

    ownerId: exercise.ownerId,
    isActive: exercise.isActive,
    isCustom: exercise.ownerId !== null,

    name: translation?.name ?? exercise.slug,
    description: translation?.description ?? '',

    difficulty: exercise.difficulty,
    trackingType: exercise.trackingType,
    mechanic: exercise.mechanic,
    force: exercise.force,
    locations: exercise.locations,

    category: {
      id: exercise.category.id,
      slug: exercise.category.slug,
      imageUrl: exercise.category.imageUrl,
      name: categoryTranslation?.name ?? exercise.category.slug,
      description: categoryTranslation?.description ?? null,
    },

    muscles: exercise.muscles.map(({ role, muscle }) => ({
      id: muscle.id,
      slug: muscle.slug,
      name: muscle.translations[0]?.name ?? muscle.slug,
      imageUrl: muscle.imageUrl,

      parentSlug: muscle.parent?.slug ?? null,
      groupSlug: muscle.parent?.slug ?? muscle.slug,

      role,
    })),

    equipment: exercise.equipment.map(({ equipment }) => ({
      id: equipment.id,
      slug: equipment.slug,
      name: equipment.translations[0]?.name ?? equipment.slug,
      imageUrl: equipment.imageUrl,
    })),

    media: exercise.media,

    instructions: translation?.instructions ?? [],
    tips: translation?.tips ?? [],
    commonMistakes: translation?.commonMistakes ?? [],
    safetyNotes: translation?.safetyNotes ?? [],
  };
};
