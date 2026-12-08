import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { HealthAnswer } from '../../generated/prisma/enums';

import { NutritionCalculatorService } from '../nutrition/services/nutrition-calculator.service';

import { CompleteOnboardingDto } from './dto/complete-onboarding.dto';

import { validateOnboarding } from './utils/onboarding.validation';

import {
  toCentimeters,
  toKilograms,
  toOptionalKilograms,
} from './utils/measurement.utils';

@Injectable()
export class OnboardingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly nutritionCalculator: NutritionCalculatorService,
  ) {}

  // Generates personalized nutrition estimates without persisting data.
  preview(dto: CompleteOnboardingDto) {
    validateOnboarding(dto);

    return this.calculateNutritionTargets(dto);
  }

  // Completes onboarding and persists the personalized user profile.
  async complete(userId: string, dto: CompleteOnboardingDto) {
    validateOnboarding(dto);

    const {
      personalInfo,
      fitnessGoal,
      activity,
      workoutExperience,
      workoutSchedule,
      nutrition,
      health,
    } = dto;

    const { measurementSystem } = personalInfo;
    const { wantsWorkoutPlan } = workoutExperience;
    const { wantsNutritionPlan } = nutrition;

    const heightCm = toCentimeters(personalInfo.height, measurementSystem);

    const weightKg = toKilograms(personalInfo.weight, measurementSystem);

    const nutritionResult = this.calculateNutritionTargets(dto);

    const completedAt = new Date();

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          isActive: true,
          onboardingCompletedAt: true,
        },
      });

      if (!user || !user.isActive) {
        throw new NotFoundException('User not found.');
      }

      if (user.onboardingCompletedAt) {
        throw new ConflictException('Onboarding has already been completed.');
      }

      // Prevents concurrent onboarding completion.
      const result = await tx.user.updateMany({
        where: {
          id: userId,
          isActive: true,
          onboardingCompletedAt: null,
        },
        data: {
          onboardingCompletedAt: completedAt,
        },
      });

      if (result.count !== 1) {
        throw new ConflictException('Unable to complete onboarding.');
      }

      const profile = await tx.userProfile.create({
        data: {
          userId,

          // Personal information
          dateOfBirth: new Date(personalInfo.dateOfBirth),
          biologicalSex: personalInfo.biologicalSex,
          measurementSystem,
          heightCm,
          weightKg,
          bodyFatPercentage: personalInfo.bodyFatPercentage,

          // Fitness goals
          goal: fitnessGoal.goal,

          targetWeightKg: toOptionalKilograms(
            fitnessGoal.targetWeight,
            measurementSystem,
          ),

          targetDate: fitnessGoal.targetDate
            ? new Date(fitnessGoal.targetDate)
            : null,

          focusAreas: fitnessGoal.focusAreas,

          // Activity information
          activityLevel: activity.level,
          dailySteps: activity.dailySteps,
          currentWorkoutsPerWeek: activity.currentWorkoutsPerWeek,

          // Workout preferences
          workoutPreferences: {
            create: {
              wantsWorkoutPlan,

              experience: wantsWorkoutPlan
                ? workoutExperience.experience
                : null,

              preferredTypes: wantsWorkoutPlan
                ? workoutExperience.preferredTypes
                : [],

              location: wantsWorkoutPlan ? workoutSchedule.location : null,

              daysPerWeek: wantsWorkoutPlan
                ? workoutSchedule.daysPerWeek
                : null,

              durationMinutes: wantsWorkoutPlan
                ? workoutSchedule.duration
                : null,

              preferredDays: wantsWorkoutPlan
                ? workoutSchedule.preferredDays
                : [],

              equipment: wantsWorkoutPlan ? workoutSchedule.equipment : [],
            },
          },

          // Nutrition preferences
          nutritionPreferences: {
            create: {
              wantsNutritionPlan,

              dietType: wantsNutritionPlan ? nutrition.dietType : null,

              mealsPerDay: wantsNutritionPlan ? nutrition.mealsPerDay : null,

              allergies: nutrition.allergies,
              intolerances: nutrition.intolerances,
              dislikedFoods: nutrition.dislikedFoods,
            },
          },

          // Health information
          healthProfile: {
            create: {
              hasLimitations: health.hasLimitations,

              limitations:
                health.hasLimitations === HealthAnswer.YES
                  ? health.limitations
                  : [],

              sleepHours: health.sleepHours,
              waterIntakeLiters: health.waterIntake,
            },
          },
        },

        select: {
          id: true,
        },
      });

      // Persists nutrition targets only for eligible profiles.
      if (nutritionResult.status === 'AVAILABLE') {
        await tx.nutritionTargets.create({
          data: {
            profileId: profile.id,
            ...nutritionResult.targets,
            calculatedAt: completedAt,
          },
        });
      }

      // Removes saved onboarding progress after completion.
      await tx.onboardingDraft.deleteMany({
        where: { userId },
      });

      return {
        onboardingCompleted: true,
        onboardingCompletedAt: completedAt,
        nutrition: nutritionResult,
      };
    });
  }

  // Returns the current onboarding completion status.
  async getStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        isActive: true,
        onboardingCompletedAt: true,
      },
    });

    if (!user || !user.isActive) {
      throw new NotFoundException('User not found.');
    }

    return {
      onboardingCompleted: user.onboardingCompletedAt !== null,
      onboardingCompletedAt: user.onboardingCompletedAt,
    };
  }

  // Centralizes nutrition eligibility and calculation logic.
  private calculateNutritionTargets(dto: CompleteOnboardingDto) {
    const { personalInfo, fitnessGoal, activity, nutrition, health } = dto;

    if (!nutrition.wantsNutritionPlan) {
      return {
        status: 'NOT_REQUESTED',
      } as const;
    }

    if (health.hasLimitations !== HealthAnswer.NO) {
      return {
        status: 'REVIEW_REQUIRED',
        reason: 'Nutrition recommendations require individual health review.',
      } as const;
    }

    return this.nutritionCalculator.calculate({
      biologicalSex: personalInfo.biologicalSex,

      dateOfBirth: new Date(personalInfo.dateOfBirth),

      heightCm: toCentimeters(
        personalInfo.height,
        personalInfo.measurementSystem,
      ),

      weightKg: toKilograms(
        personalInfo.weight,
        personalInfo.measurementSystem,
      ),

      activityLevel: activity.level,
      goal: fitnessGoal.goal,
    });
  }
}
