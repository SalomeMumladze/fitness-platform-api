import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { HealthAnswer } from '../../generated/prisma/enums';
import type { Prisma } from '../../generated/prisma/client';

import { NutritionCalculatorService } from '../nutrition/services/nutrition-calculator.service';

import { UpdateAccountInfoDto } from './dto/pdate-account-info.dto';
import { UpdatePersonalInfoDto } from './dto/update-personal-info.dto';
import { UpdateFitnessGoalDto } from './dto/update-fitness-goal.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';
import { UpdateWorkoutPreferencesDto } from './dto/update-workout-preferences.dto';
import { UpdateNutritionPreferencesDto } from './dto/update-nutrition-preferences.dto';
import { UpdateHealthDto } from './dto/update-health.dto';

const PROFILE_INCLUDE = {
  workoutPreferences: true,
  nutritionPreferences: true,
  healthProfile: true,

  user: {
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      avatarUrl: true,
      createdAt: true,
      emailVerifiedAt: true,
    },
  },
} satisfies Prisma.UserProfileInclude;

@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly nutritionCalculator: NutritionCalculatorService,
  ) {}

  // Returns the authenticated user's profile.
  async getProfile(userId: string) {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      include: PROFILE_INCLUDE,
    });

    if (!profile) {
      throw new NotFoundException('Profile not found.');
    }

    return profile;
  }

  // Updates basic account information.
  async updateAccountInfo(userId: string, dto: UpdateAccountInfoDto) {
    await this.getProfile(userId);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        firstName: dto.firstName?.trim(),
        lastName: dto.lastName?.trim(),
      },
    });

    return this.getProfile(userId);
  }

  // Updates personal measurements and recalculates nutrition targets.
  async updatePersonalInfo(userId: string, dto: UpdatePersonalInfoDto) {
    const { dateOfBirth, ...data } = dto;

    if (dateOfBirth) {
      const birthDate = new Date(dateOfBirth);

      if (birthDate >= new Date()) {
        throw new BadRequestException('Invalid date of birth.');
      }
    }

    return this.updateProfile(userId, {
      ...data,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
    });
  }

  // Updates fitness goals.
  async updateFitnessGoal(userId: string, dto: UpdateFitnessGoalDto) {
    const { targetDate, ...data } = dto;

    if (targetDate && new Date(targetDate) <= new Date()) {
      throw new BadRequestException('Target date must be in the future.');
    }

    return this.updateProfile(userId, {
      ...data,
      targetDate:
        targetDate === undefined
          ? undefined
          : targetDate
            ? new Date(targetDate)
            : null,
    });
  }

  // Updates daily activity information.
  async updateActivity(userId: string, dto: UpdateActivityDto) {
    return this.updateProfile(userId, dto);
  }

  // Updates workout preferences.
  async updateWorkoutPreferences(
    userId: string,
    dto: UpdateWorkoutPreferencesDto,
  ) {
    return this.updateProfile(userId, {
      workoutPreferences: {
        update: dto,
      },
    });
  }

  // Updates nutrition preferences.
  async updateNutritionPreferences(
    userId: string,
    dto: UpdateNutritionPreferencesDto,
  ) {
    return this.updateProfile(userId, {
      nutritionPreferences: {
        update: dto,
      },
    });
  }

  // Updates health information.
  async updateHealth(userId: string, dto: UpdateHealthDto) {
    return this.updateProfile(userId, {
      healthProfile: {
        update: {
          ...dto,
          limitations:
            dto.hasLimitations && dto.hasLimitations !== HealthAnswer.YES
              ? []
              : dto.limitations,
        },
      },
    });
  }

  // Returns current body metrics and nutrition targets.
  async getMetrics(userId: string) {
    const profile = await this.getProfile(userId);

    const bmi = profile.weightKg / (profile.heightCm / 100) ** 2;

    const adultDate = new Date(profile.dateOfBirth);

    adultDate.setUTCFullYear(adultDate.getUTCFullYear() + 20);

    const isAdult = new Date() >= adultDate;

    const bmiCategory = !isAdult
      ? null
      : bmi < 18.5
        ? 'UNDERWEIGHT'
        : bmi < 25
          ? 'HEALTHY_WEIGHT'
          : bmi < 30
            ? 'OVERWEIGHT'
            : 'OBESITY';

    const nutritionTargets = await this.prisma.nutritionTargets.findUnique({
      where: { profileId: profile.id },
    });

    return {
      bmi: isAdult ? Number(bmi.toFixed(2)) : null,
      bmiCategory,
      heightCm: profile.heightCm,
      weightKg: profile.weightKg,
      targetWeightKg: profile.targetWeightKg,
      bodyFatPercentage: profile.bodyFatPercentage,
      nutritionTargets,
    };
  }

  // Updates profile data and nutrition targets atomically.
  private async updateProfile(
    userId: string,
    data: Prisma.UserProfileUpdateInput,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.userProfile.findUnique({
        where: { userId },
        select: { id: true },
      });

      if (!existing) {
        throw new NotFoundException('Profile not found.');
      }

      const profile = await tx.userProfile.update({
        where: { userId },
        data,
        include: PROFILE_INCLUDE,
      });

      await this.recalculateNutritionTargets(tx, profile.id);

      return profile;
    });
  }

  // Recalculates targets using the latest profile information.
  private async recalculateNutritionTargets(
    tx: Prisma.TransactionClient,
    profileId: string,
  ) {
    const profile = await tx.userProfile.findUniqueOrThrow({
      where: { id: profileId },
      include: {
        nutritionPreferences: true,
        healthProfile: true,
      },
    });

    if (
      !profile.nutritionPreferences?.wantsNutritionPlan ||
      profile.healthProfile?.hasLimitations !== HealthAnswer.NO
    ) {
      await tx.nutritionTargets.deleteMany({
        where: { profileId },
      });

      return;
    }

    const result = this.nutritionCalculator.calculate({
      biologicalSex: profile.biologicalSex,
      dateOfBirth: profile.dateOfBirth,
      heightCm: profile.heightCm,
      weightKg: profile.weightKg,
      activityLevel: profile.activityLevel,
      goal: profile.goal,
    });

    if (result.status !== 'AVAILABLE') {
      await tx.nutritionTargets.deleteMany({
        where: { profileId },
      });

      return;
    }

    const data = {
      ...result.targets,
      calculatedAt: new Date(),
    };

    await tx.nutritionTargets.upsert({
      where: { profileId },

      create: {
        profileId,
        ...data,
      },

      update: data,
    });
  }
}
