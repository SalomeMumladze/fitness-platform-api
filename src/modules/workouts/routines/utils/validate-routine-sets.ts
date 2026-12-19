import { BadRequestException } from '@nestjs/common';

import type { RoutineExerciseDto } from '../dto/routine-exercise.dto';

import {
  ROUTINE_TRACKING_FIELDS,
  ROUTINE_TRACKING_FIELD_NAMES,
  type RoutineTrackingField,
} from './routine-tracking-fields';

export function validateRoutineSets(exercise: RoutineExerciseDto): void {
  const fields: readonly RoutineTrackingField[] =
    ROUTINE_TRACKING_FIELDS[exercise.trackingType];

  const orders = new Set<number>();

  for (const set of exercise.sets) {
    const context = `Exercise ${exercise.sortOrder + 1}, set ${set.sortOrder + 1}`;

    if (orders.has(set.sortOrder)) {
      throw new BadRequestException(`${context}: duplicate set sort order.`);
    }

    orders.add(set.sortOrder);

    for (const field of ROUTINE_TRACKING_FIELD_NAMES) {
      const value = set[field];

      if (fields.includes(field)) {
        if (value == null) {
          throw new BadRequestException(`${context}: ${field} is required.`);
        }
      } else if (value != null) {
        throw new BadRequestException(
          `${context}: ${field} is not allowed for ${exercise.trackingType}.`,
        );
      }
    }

    if (set.maxReps != null) {
      if (!fields.includes('reps')) {
        throw new BadRequestException(`${context}: maxReps is not allowed.`);
      }

      if (set.reps == null || set.maxReps < set.reps) {
        throw new BadRequestException(
          `${context}: maxReps must be greater than or equal to reps.`,
        );
      }
    }
  }
}
