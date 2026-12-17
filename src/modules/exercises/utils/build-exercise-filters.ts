import type { Prisma } from 'src/generated/prisma/client';

import type { GetExercisesQueryDto } from '../dto/get-exercises-query.dto';

import type { ExerciseActor } from '../types/exercise-management.types';

import { buildMuscleFilter } from './build-muscle-filter';
import { buildExerciseVisibility } from './build-exercise-visibility';

// Build database filters from validated query parameters.
export const buildExerciseFilters = (
  query: GetExercisesQueryDto,
  actor: ExerciseActor,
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
    visibility,
  } = query;

  const searchTerm = search?.trim();

  const equipmentValues = (equipment ?? []).filter((value) => value !== 'ALL');

  const filters: Prisma.ExerciseWhereInput[] = [
    buildExerciseVisibility({
      actor,
      visibility,
      favoritesOnly,
      customOnly,
    }),

    {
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

  // Match the selected muscle and role on the same relation.
  const muscleFilter = buildMuscleFilter(muscle, muscleRole);

  if (muscleFilter) {
    filters.push(muscleFilter);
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

  if (difficulty) {
    filters.push({ difficulty });
  }

  if (location?.length) {
    filters.push({
      locations: {
        hasSome: location,
      },
    });
  }

  if (mechanic) {
    filters.push({ mechanic });
  }

  if (force) {
    filters.push({ force });
  }

  return {
    AND: filters,
  };
};
