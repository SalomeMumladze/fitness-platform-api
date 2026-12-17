import { ForbiddenException, UnauthorizedException } from '@nestjs/common';

import type { ExerciseManagementOptions } from '../types/exercise-management.types';

interface ExerciseManagementAccess {
  ownerId: string | null;
  deletedAt: null;
}

export const buildExerciseManagementAccess = ({
  actor,
  scope,
}: ExerciseManagementOptions): ExerciseManagementAccess => {
  if (!actor?.id) {
    throw new UnauthorizedException();
  }

  if (scope === 'SYSTEM') {
    if (actor.role !== 'ADMIN') {
      throw new ForbiddenException('Administrator access is required.');
    }

    return {
      ownerId: null,
      deletedAt: null,
    };
  }

  if (scope !== 'CUSTOM') {
    throw new ForbiddenException();
  }

  return {
    ownerId: actor.id,
    deletedAt: null,
  };
};
