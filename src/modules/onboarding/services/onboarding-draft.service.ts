import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../../../prisma/prisma.service';

import type { Prisma } from '../../../generated/prisma/client';

import { SaveOnboardingDraftDto } from '../dto/save-onboarding-draft.dto';

@Injectable()
export class OnboardingDraftService {
  constructor(private readonly prisma: PrismaService) {}

  // Returns saved onboarding progress.
  async get(userId: string) {
    return this.prisma.onboardingDraft.findUnique({
      where: { userId },
      select: {
        currentStep: true,
        data: true,
        version: true,
        updatedAt: true,
      },
    });
  }

  // Creates or updates onboarding progress.
  async save(userId: string, dto: SaveOnboardingDraftDto) {
    if (Buffer.byteLength(JSON.stringify(dto.data)) > 32_768) {
      throw new BadRequestException('Onboarding data is too large.');
    }

    const data = dto.data as Prisma.InputJsonObject;

    return this.prisma.$transaction(async (tx) => {
      const result = await tx.user.updateMany({
        where: {
          id: userId,
          isActive: true,
          onboardingCompletedAt: null,
        },
        data: {
          updatedAt: new Date(),
        },
      });

      if (!result.count) {
        const user = await tx.user.findUnique({
          where: { id: userId },
        });

        if (!user || !user.isActive) {
          throw new NotFoundException('User not found.');
        }

        throw new ConflictException('Onboarding has already been completed.');
      }

      return tx.onboardingDraft.upsert({
        where: { userId },

        create: {
          userId,
          currentStep: dto.currentStep,
          data,
        },

        update: {
          currentStep: dto.currentStep,
          data,
        },

        select: {
          currentStep: true,
          data: true,
          version: true,
          updatedAt: true,
        },
      });
    });
  }
}
