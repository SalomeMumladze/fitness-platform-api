export const MINIMUM_AGE = 18;

export const INCH_TO_CM = 2.54;
export const POUND_TO_KG = 0.45359237;

export const FOCUS_AREAS = [
  'FULL_BODY',
  'ABS',
  'GLUTES',
  'LEGS',
  'ARMS',
  'BACK',
  'CHEST',
  'SHOULDERS',
] as const;

export const WORKOUT_TYPES = [
  'STRENGTH',
  'CARDIO',
  'HIIT',
  'YOGA',
  'PILATES',
  'BODYWEIGHT',
  'RUNNING',
  'CYCLING',
  'SWIMMING',
  'STRETCHING',
  'FUNCTIONAL',
  'NO_PREFERENCE',
] as const;

export const WORKOUT_EQUIPMENT = [
  'NONE',
  'DUMBBELLS',
  'BARBELL',
  'RESISTANCE_BANDS',
  'KETTLEBELLS',
  'YOGA_MAT',
  'PULL_UP_BAR',
  'BENCH',
  'MACHINES',
  'CARDIO_MACHINES',
] as const;

export const PERSONAL_INFO_LIMITS = {
  HEIGHT_CM: {
    MIN: 100,
    MAX: 250,
  },

  WEIGHT_KG: {
    MIN: 30,
    MAX: 350,
  },
} as const;
