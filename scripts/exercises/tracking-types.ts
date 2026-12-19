import { ExerciseTrackingType } from "src/generated/prisma/enums"

export const TRACKING_TYPE_BY_SLUG: Record<string, ExerciseTrackingType> = {
  '21s-bicep-curl': ExerciseTrackingType.WEIGHT_REPS,
  'barbell-curl': ExerciseTrackingType.WEIGHT_REPS,
  'bench-press-barbell': ExerciseTrackingType.WEIGHT_REPS,
  'arnold-press-dumbbell': ExerciseTrackingType.WEIGHT_REPS,

  'ab-scissors': ExerciseTrackingType.REPS,
  'ab-wheel': ExerciseTrackingType.REPS,
  'bench-dip': ExerciseTrackingType.REPS,
  'assisted-pistol-squats': ExerciseTrackingType.REPS,
  'band-pullaparts': ExerciseTrackingType.REPS,
  'back-extension-hyperextension': ExerciseTrackingType.REPS,

  aerobics: ExerciseTrackingType.DURATION,
  'battle-ropes': ExerciseTrackingType.DURATION,

  'air-bike': ExerciseTrackingType.DISTANCE_DURATION,

  'back-extension-weighted-hyperextension':
    ExerciseTrackingType.WEIGHTED_BODYWEIGHT,
};

export function resolveTrackingType(
  slug: string,
): ExerciseTrackingType | undefined {
  return TRACKING_TYPE_BY_SLUG[slug];
}