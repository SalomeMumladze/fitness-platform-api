import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module';

import { NutritionController } from './nutrition.controller';

import { NutritionCalculatorService } from './services/nutrition-calculator.service';

import { NutritionTargetsService } from './services/nutrition-targets.service';

@Module({
  imports: [PrismaModule],

  controllers: [NutritionController],

  providers: [
    NutritionCalculatorService,
    NutritionTargetsService,
  ],

  exports: [
    NutritionCalculatorService,
    NutritionTargetsService,
  ],
})
export class NutritionModule {}