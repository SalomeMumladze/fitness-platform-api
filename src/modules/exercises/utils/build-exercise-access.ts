import { UnauthorizedException } from '@nestjs/common';

import type { Prisma } from 'src/generated/prisma/client';

// Allow access only to public and user-owned exercises.
export const buildExerciseAccess = (
  userId: string,
): Prisma.ExerciseWhereInput => {
  if (!userId) {
    throw new UnauthorizedException();
  }

  return {
    OR: [{ ownerId: null }, { ownerId: userId }],
  };
};
