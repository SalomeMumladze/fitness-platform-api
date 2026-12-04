import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';

import { OnboardingController } from './onboarding.controller';
import { OnboardingService } from './onboarding.service';
import { OnboardingGuard } from './guards/onboarding.guard';

@Module({
  imports: [PrismaModule],
  controllers: [OnboardingController],
  providers: [OnboardingService, OnboardingGuard],
  exports: [OnboardingGuard],
})
export class OnboardingModule {}
