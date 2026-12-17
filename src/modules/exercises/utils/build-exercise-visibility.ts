import type { Prisma } from 'src/generated/prisma/client';

import { buildExerciseAccess } from './build-exercise-access';

interface ExerciseVisibilityOptions {
  userId: string;
  favoritesOnly?: boolean;
  customOnly?: boolean;
}

// Apply user-specific exercise visibility.
export const buildExerciseVisibility = ({
  userId,
  favoritesOnly,
  customOnly,
}: ExerciseVisibilityOptions): Prisma.ExerciseWhereInput => {
  const filters: Prisma.ExerciseWhereInput[] = [buildExerciseAccess(userId)];

  if (favoritesOnly === true) {
    filters.push({
      favorites: {
        some: { userId },
      },
    });
  }

  if (customOnly === true) {
    filters.push({
      ownerId: userId,
    });
  }

  return {
    AND: filters,
  };
};
