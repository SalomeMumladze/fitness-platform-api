import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';
import { NutritionModule } from '../nutrition/nutrition.module';

import { OnboardingController } from './onboarding.controller';
import { OnboardingService } from './onboarding.service';

import { OnboardingGuard } from './guards/onboarding.guard';
import { OnboardingDraftService } from './services/onboarding-draft.service';

@Module({
  imports: [PrismaModule, NutritionModule],

  controllers: [OnboardingController],

  providers: [OnboardingService, OnboardingGuard, OnboardingDraftService],

  exports: [OnboardingGuard],
})
export class OnboardingModule {}
