import { UnauthorizedException } from '@nestjs/common';

import type { Prisma } from 'src/generated/prisma/client';

// Allow access to system and user-owned exercises.
export const buildExerciseAccess = (
  userId: string,
): Prisma.ExerciseWhereInput => {
  if (!userId) {
    throw new UnauthorizedException();
  }

  return {
    deletedAt: null,
    OR: [{ ownerId: null }, { ownerId: userId }],
  };
};
