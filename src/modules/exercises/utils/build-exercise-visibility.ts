import type { Prisma } from 'src/generated/prisma/client';

import { ExerciseVisibility } from '../types/exercise-management.types';

import type { ExerciseActor } from '../types/exercise-management.types';

import { buildExerciseAccess } from './build-exercise-access';

interface ExerciseVisibilityOptions {
  actor: ExerciseActor;
  visibility?: ExerciseVisibility;
  favoritesOnly?: boolean;
  customOnly?: boolean;
}

// Restrict hidden exercises to authorized managers.
export const buildExerciseVisibility = ({
  actor,
  visibility = ExerciseVisibility.ACTIVE,
  favoritesOnly,
  customOnly,
}: ExerciseVisibilityOptions): Prisma.ExerciseWhereInput => {
  const filters: Prisma.ExerciseWhereInput[] = [
    buildExerciseAccess(actor?.id),
    { deletedAt: null },
  ];

  const managementAccess: Prisma.ExerciseWhereInput =
    actor.role === 'ADMIN'
      ? {
          OR: [{ ownerId: null }, { ownerId: actor.id }],
        }
      : {
          ownerId: actor.id,
        };

  const hiddenAccess: Prisma.ExerciseWhereInput = {
    AND: [{ isActive: false }, managementAccess],
  };

  switch (visibility) {
    case ExerciseVisibility.HIDDEN:
      filters.push(hiddenAccess);
      break;

    case ExerciseVisibility.ALL:
      filters.push({
        OR: [{ isActive: true }, hiddenAccess],
      });
      break;

    case ExerciseVisibility.ACTIVE:
    default:
      filters.push({
        isActive: true,
      });
      break;
  }

  if (favoritesOnly === true) {
    filters.push({
      favorites: {
        some: {
          userId: actor.id,
        },
      },
    });
  }

  if (customOnly === true) {
    filters.push({
      ownerId: actor.id,
    });
  }

  return {
    AND: filters,
  };
};
