import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';

import { PrismaService } from '../../../prisma/prisma.service';

import { NutritionCalculatorService } from './nutrition-calculator.service';

@Injectable()
export class NutritionTargetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly calculator: NutritionCalculatorService,
  ) {}

  async getTargets(userId: string) {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },

      select: {
        nutritionTargets: true,
      },
    });

    if (!profile) {
      throw new NotFoundException('User profile not found.');
    }

    return profile.nutritionTargets;
  }

  async recalculate(userId: string) {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },

      include: {
        healthProfile: true,
      },
    });

    if (!profile) {
      throw new NotFoundException('User profile not found.');
    }

    if (
      !profile.healthProfile ||
      profile.healthProfile.hasLimitations !== 'NO'
    ) {
      throw new UnprocessableEntityException(
        'Automatic nutrition targets require individual review.',
      );
    }

    const result = this.calculator.calculate({
      biologicalSex: profile.biologicalSex,
      dateOfBirth: profile.dateOfBirth,
      heightCm: profile.heightCm,
      weightKg: profile.weightKg,
      activityLevel: profile.activityLevel,
      goal: profile.goal,
    });

    if (result.status === 'REVIEW_REQUIRED') {
      throw new UnprocessableEntityException(result.reason);
    }

    const data = {
      ...result.targets,
      calculatedAt: new Date(),
    };

    return this.prisma.nutritionTargets.upsert({
      where: {
        profileId: profile.id,
      },

      create: {
        profileId: profile.id,
        ...data,
      },

      update: data,
    });
  }
}
