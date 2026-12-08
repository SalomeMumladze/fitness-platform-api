import { Injectable } from '@nestjs/common';

import { BiologicalSex, FitnessGoal } from '../../../generated/prisma/enums';

import { NUTRITION_CONSTANTS } from '../constants/nutrition.constants';

import type {
  NutritionCalculationInput,
  NutritionCalculationOutcome,
} from '../types/nutrition.types';

@Injectable()
export class NutritionCalculatorService {
  // Calculates estimated daily energy and nutrition requirements.
  calculate(
    input: NutritionCalculationInput,
    now = new Date(),
  ): NutritionCalculationOutcome {
    const age = this.calculateAge(input.dateOfBirth, now);

    if (!this.isEligible(input, age)) {
      return this.reviewRequired(
        'Automatic nutrition targets are unavailable for this profile.',
      );
    }

    const bmi = this.calculateBmi(input.weightKg, input.heightCm);

    if (input.goal === FitnessGoal.LOSE_WEIGHT && bmi < 18.5) {
      return this.reviewRequired(
        'Weight loss recommendations require individual review.',
      );
    }

    const bmr = this.calculateBmr(input, age);

    const tdee =
      bmr * NUTRITION_CONSTANTS.ACTIVITY_MULTIPLIERS[input.activityLevel];

    const dailyCalories = Math.round(
      tdee * (1 + NUTRITION_CONSTANTS.CALORIE_ADJUSTMENTS[input.goal]),
    );

    if (
      !Number.isFinite(bmr) ||
      !Number.isFinite(tdee) ||
      !Number.isFinite(dailyCalories) ||
      bmr <= 0 ||
      tdee <= 0 ||
      dailyCalories < NUTRITION_CONSTANTS.LIMITS.MIN_ESTIMATED_CALORIES
    ) {
      return this.reviewRequired(
        'The estimated calorie target requires individual review.',
      );
    }

    const macros = this.calculateMacros(input, dailyCalories);

    if (!macros) {
      return this.reviewRequired(
        'Unable to generate balanced macronutrient targets.',
      );
    }

    return {
      status: 'AVAILABLE',
      targets: {
        bmr: Math.round(bmr),
        tdee: Math.round(tdee),
        dailyCalories,
        ...macros,
      },
    };
  }

  // Validates eligibility for automatic nutrition estimation.
  private isEligible(input: NutritionCalculationInput, age: number): boolean {
    const { MIN_AGE, MAX_AGE } = NUTRITION_CONSTANTS.LIMITS;

    return (
      Number.isFinite(age) &&
      age >= MIN_AGE &&
      age <= MAX_AGE &&
      Number.isFinite(input.heightCm) &&
      Number.isFinite(input.weightKg) &&
      input.heightCm > 0 &&
      input.weightKg > 0 &&
      (input.biologicalSex === BiologicalSex.MALE ||
        input.biologicalSex === BiologicalSex.FEMALE)
    );
  }

  // Calculates age using the actual birthday.
  private calculateAge(dateOfBirth: Date, now: Date): number {
    let age = now.getUTCFullYear() - dateOfBirth.getUTCFullYear();

    const month = now.getUTCMonth() - dateOfBirth.getUTCMonth();

    if (
      month < 0 ||
      (month === 0 && now.getUTCDate() < dateOfBirth.getUTCDate())
    ) {
      age--;
    }

    return age;
  }

  // Calculates body mass index for initial safety screening.
  private calculateBmi(weightKg: number, heightCm: number): number {
    const heightMeters = heightCm / 100;

    return weightKg / heightMeters ** 2;
  }

  // Calculates BMR using the Mifflin–St Jeor equation.
  private calculateBmr(input: NutritionCalculationInput, age: number): number {
    const {
      WEIGHT_FACTOR,
      HEIGHT_FACTOR,
      AGE_FACTOR,
      MALE_OFFSET,
      FEMALE_OFFSET,
    } = NUTRITION_CONSTANTS.BMR;

    const offset =
      input.biologicalSex === BiologicalSex.MALE ? MALE_OFFSET : FEMALE_OFFSET;

    return (
      WEIGHT_FACTOR * input.weightKg +
      HEIGHT_FACTOR * input.heightCm -
      AGE_FACTOR * age +
      offset
    );
  }

  // Distributes daily calories between macronutrients.
  private calculateMacros(
    input: NutritionCalculationInput,
    dailyCalories: number,
  ) {
    const { PROTEIN_KCAL, CARBS_KCAL, FAT_KCAL, FAT_RATIO } =
      NUTRITION_CONSTANTS.MACRONUTRIENTS;

    const proteinGrams = Math.round(
      input.weightKg * NUTRITION_CONSTANTS.PROTEIN_PER_KG[input.goal],
    );

    const fatsGrams = Math.round((dailyCalories * FAT_RATIO) / FAT_KCAL);

    const remainingCalories =
      dailyCalories - proteinGrams * PROTEIN_KCAL - fatsGrams * FAT_KCAL;

    if (
      !Number.isFinite(proteinGrams) ||
      !Number.isFinite(fatsGrams) ||
      !Number.isFinite(remainingCalories) ||
      proteinGrams <= 0 ||
      fatsGrams <= 0 ||
      remainingCalories <= 0
    ) {
      return null;
    }

    const carbsGrams = Math.round(remainingCalories / CARBS_KCAL);

    return {
      proteinGrams,
      carbsGrams,
      fatsGrams,
    };
  }

  // Returns a consistent response when individual review is required.
  private reviewRequired(reason: string): NutritionCalculationOutcome {
    return {
      status: 'REVIEW_REQUIRED',
      reason,
    };
  }
}
