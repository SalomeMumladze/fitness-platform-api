import type {
  ActivityLevel,
  BiologicalSex,
  FitnessGoal,
} from '../../../generated/prisma/enums';

export interface NutritionCalculationInput {
  biologicalSex: BiologicalSex;
  dateOfBirth: Date;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: FitnessGoal;
}

export interface NutritionCalculationResult {
  bmr: number;
  tdee: number;
  dailyCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatsGrams: number;
}

export type NutritionCalculationOutcome =
  | {
      status: 'AVAILABLE';
      targets: NutritionCalculationResult;
    }
  | {
      status: 'REVIEW_REQUIRED';
      reason: string;
    };
