import { BadRequestException } from '@nestjs/common';

import {
  ROUTINE_TRACKING_FIELDS,
  ROUTINE_TRACKING_FIELD_NAMES,
  type RoutineTrackingField,
} from '../../routines/utils/routine-tracking-fields';

import type { SessionExerciseDto } from '../dto/session-exercise.dto';

export function validateSessionExercises(
  exercises: SessionExerciseDto[],
): void {
  const exerciseIds = new Set<string>();
  const exerciseOrders = new Set<number>();
  const setIds = new Set<string>();

  for (const exercise of exercises) {
    if (exerciseIds.has(exercise.id)) {
      throw new BadRequestException('Duplicate session exercise ID.');
    }

    if (exerciseOrders.has(exercise.sortOrder)) {
      throw new BadRequestException('Duplicate exercise sort order.');
    }

    exerciseIds.add(exercise.id);
    exerciseOrders.add(exercise.sortOrder);

    const fields: readonly RoutineTrackingField[] =
      ROUTINE_TRACKING_FIELDS[exercise.trackingType];

    const setOrders = new Set<number>();

    for (const set of exercise.sets) {
      const context =
        `Exercise ${exercise.sortOrder + 1}, ` + `set ${set.sortOrder + 1}`;

      if (setIds.has(set.id)) {
        throw new BadRequestException(`${context}: duplicate set ID.`);
      }

      if (setOrders.has(set.sortOrder)) {
        throw new BadRequestException(`${context}: duplicate set sort order.`);
      }

      setIds.add(set.id);
      setOrders.add(set.sortOrder);

      for (const field of ROUTINE_TRACKING_FIELD_NAMES) {
        const value = set[field];
        const isAllowed = fields.includes(field);

        if (!isAllowed && value != null) {
          throw new BadRequestException(`${context}: ${field} is not allowed.`);
        }

        if (isAllowed && set.isCompleted && value == null) {
          throw new BadRequestException(`${context}: ${field} is required.`);
        }
      }
    }
  }
}
