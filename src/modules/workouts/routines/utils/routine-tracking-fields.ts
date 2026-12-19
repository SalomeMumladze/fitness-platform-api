import type { ExerciseTrackingType } from '../../../../generated/prisma/enums';

import type { RoutineSetDto } from '../dto/routine-set.dto';

export type RoutineTrackingField = keyof Pick<
  RoutineSetDto,
  'weight' | 'reps' | 'durationSeconds' | 'distanceMeters'
>;

export const ROUTINE_TRACKING_FIELDS = {
  WEIGHT_REPS: ['weight', 'reps'],
  REPS: ['reps'],
  DURATION: ['durationSeconds'],
  DISTANCE_DURATION: ['distanceMeters', 'durationSeconds'],
  WEIGHT_DURATION: ['weight', 'durationSeconds'],
  WEIGHT_DISTANCE: ['weight', 'distanceMeters'],
  ASSISTED_WEIGHT_REPS: ['weight', 'reps'],
  WEIGHTED_BODYWEIGHT: ['weight', 'reps'],
} as const satisfies Record<
  ExerciseTrackingType,
  readonly RoutineTrackingField[]
>;

export const ROUTINE_TRACKING_FIELD_NAMES = [
  'weight',
  'reps',
  'durationSeconds',
  'distanceMeters',
] as const satisfies readonly RoutineTrackingField[];
