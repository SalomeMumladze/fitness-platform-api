import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { HealthAnswer } from '../../generated/prisma/enums';

import { CompleteOnboardingDto } from './dto/complete-onboarding.dto';

import { validateOnboarding } from './utils/onboarding.validation';

import {
  toCentimeters,
  toKilograms,
  toOptionalKilograms,
} from './utils/measurement.utils';

@Injectable()
export class OnboardingService {
  constructor(private readonly prisma: PrismaService) {}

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

      await tx.userProfile.create({
        data: {
          userId,

          dateOfBirth: new Date(personalInfo.dateOfBirth),
          biologicalSex: personalInfo.biologicalSex,
          measurementSystem,

          heightCm: toCentimeters(personalInfo.height, measurementSystem),

          weightKg: toKilograms(personalInfo.weight, measurementSystem),

          bodyFatPercentage: personalInfo.bodyFatPercentage,

          goal: fitnessGoal.goal,

          targetWeightKg: toOptionalKilograms(
            fitnessGoal.targetWeight,
            measurementSystem,
          ),

          targetDate: fitnessGoal.targetDate
            ? new Date(fitnessGoal.targetDate)
            : null,

          focusAreas: fitnessGoal.focusAreas,

          activityLevel: activity.level,
          dailySteps: activity.dailySteps,
          currentWorkoutsPerWeek: activity.currentWorkoutsPerWeek,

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
      });

      return {
        onboardingCompleted: true,
        onboardingCompletedAt: completedAt,
      };
    });
  }

  async getStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        onboardingCompletedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return {
      onboardingCompleted: user.onboardingCompletedAt !== null,
      onboardingCompletedAt: user.onboardingCompletedAt,
    };
  }
}
