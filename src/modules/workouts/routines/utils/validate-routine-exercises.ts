import { BadRequestException } from '@nestjs/common';

import type { RoutineExerciseDto } from '../dto/routine-exercise.dto';

import { validateRoutineSets } from './validate-routine-sets';

export function validateRoutineExercises(
  exercises: RoutineExerciseDto[],
): void {
  const orders = new Set<number>();

  for (const exercise of exercises) {
    if (orders.has(exercise.sortOrder)) {
      throw new BadRequestException(
        'Duplicate exercise sort order.',
      );
    }

    orders.add(exercise.sortOrder);

    validateRoutineSets(exercise);
  }
}