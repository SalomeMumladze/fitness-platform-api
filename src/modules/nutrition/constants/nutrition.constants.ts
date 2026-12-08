import { ActivityLevel, FitnessGoal } from '../../../generated/prisma/enums';

export const NUTRITION_CONSTANTS = {
  BMR: {
    WEIGHT_FACTOR: 10,
    HEIGHT_FACTOR: 6.25,
    AGE_FACTOR: 5,
    MALE_OFFSET: 5,
    FEMALE_OFFSET: -161,
  },

  ACTIVITY_MULTIPLIERS: {
    [ActivityLevel.SEDENTARY]: 1.2,
    [ActivityLevel.LIGHTLY_ACTIVE]: 1.375,
    [ActivityLevel.MODERATELY_ACTIVE]: 1.55,
    [ActivityLevel.VERY_ACTIVE]: 1.725,
    [ActivityLevel.EXTRA_ACTIVE]: 1.9,
  } satisfies Record<ActivityLevel, number>,

  CALORIE_ADJUSTMENTS: {
    [FitnessGoal.LOSE_WEIGHT]: -0.15,
    [FitnessGoal.GAIN_WEIGHT]: 0.1,
    [FitnessGoal.MAINTAIN_WEIGHT]: 0,
    [FitnessGoal.BUILD_MUSCLE]: 0.1,
    [FitnessGoal.BODY_RECOMPOSITION]: 0,
    [FitnessGoal.IMPROVE_FITNESS]: 0,
    [FitnessGoal.HEALTHY_LIFESTYLE]: 0,
  } satisfies Record<FitnessGoal, number>,

  PROTEIN_PER_KG: {
    [FitnessGoal.LOSE_WEIGHT]: 1.8,
    [FitnessGoal.GAIN_WEIGHT]: 1.6,
    [FitnessGoal.MAINTAIN_WEIGHT]: 1.2,
    [FitnessGoal.BUILD_MUSCLE]: 2,
    [FitnessGoal.BODY_RECOMPOSITION]: 2,
    [FitnessGoal.IMPROVE_FITNESS]: 1.6,
    [FitnessGoal.HEALTHY_LIFESTYLE]: 1.2,
  } satisfies Record<FitnessGoal, number>,

  MACRONUTRIENTS: {
    PROTEIN_KCAL: 4,
    CARBS_KCAL: 4,
    FAT_KCAL: 9,
    FAT_RATIO: 0.28,
  },

  LIMITS: {
    MIN_AGE: 18,
    MAX_AGE: 100,
    MIN_ESTIMATED_CALORIES: 1500,
  },

  VERSION: '1.0.0',
} as const;
