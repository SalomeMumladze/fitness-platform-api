import type { Prisma } from 'src/generated/prisma/client';

import type { GetExercisesQueryDto } from '../dto/get-exercises-query.dto';

import { buildExerciseVisibility } from './build-exercise-visibility';

// Build database filters from validated query parameters.
export const buildExerciseFilters = (
  query: GetExercisesQueryDto,
  userId: string,
): Prisma.ExerciseWhereInput => {
  const {
    language,
    search,
    category,
    muscle,
    equipment,
    difficulty,
    muscleRole,
    location,
    mechanic,
    force,
    favoritesOnly,
    customOnly,
  } = query;

  const searchTerm = search?.trim();

  const muscles = (muscle ?? []).filter((value) => value !== 'ALL');

  const equipmentValues = (equipment ?? []).filter((value) => value !== 'ALL');

  const filters: Prisma.ExerciseWhereInput[] = [
    buildExerciseVisibility({
      userId,
      favoritesOnly,
      customOnly,
    }),

    {
      isActive: true,

      translations: {
        some: {
          language,

          ...(searchTerm && {
            name: {
              contains: searchTerm,
              mode: 'insensitive',
            },
          }),
        },
      },
    },
  ];

  // Category filter.
  if (category && category !== 'ALL') {
    filters.push({
      category: {
        slug: category,
      },
    });
  }

  // Muscle and muscle role filters.
  if (muscles.length || muscleRole) {
    filters.push({
      muscles: {
        some: {
          ...(muscles.length && {
            muscle: {
              slug: {
                in: muscles,
              },
            },
          }),

          ...(muscleRole && {
            role: muscleRole,
          }),
        },
      },
    });
  }

  // Equipment and bodyweight filters.
  if (equipmentValues.length) {
    const equipmentFilters: Prisma.ExerciseWhereInput[] = [];

    const includesBodyweight = equipmentValues.includes('BODYWEIGHT');

    const equipmentSlugs = equipmentValues.filter(
      (value) => value !== 'BODYWEIGHT',
    );

    if (includesBodyweight) {
      equipmentFilters.push({
        equipment: {
          none: {},
        },
      });
    }

    if (equipmentSlugs.length) {
      equipmentFilters.push({
        equipment: {
          some: {
            equipment: {
              slug: {
                in: equipmentSlugs,
              },
            },
          },
        },
      });
    }

    filters.push({
      OR: equipmentFilters,
    });
  }

  // Difficulty filter.
  if (difficulty) {
    filters.push({ difficulty });
  }

  // Match any selected workout location.
  if (location?.length) {
    filters.push({
      locations: {
        hasSome: location,
      },
    });
  }

  // Exercise mechanic filter.
  if (mechanic) {
    filters.push({ mechanic });
  }

  // Exercise force filter.
  if (force) {
    filters.push({ force });
  }

  return {
    AND: filters,
  };
};
