import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { PrismaModule } from '../../prisma/prisma.module';
import { NutritionModule } from '../nutrition/nutrition.module';

import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { AvatarService } from './services/avatar.service';

@Module({
  imports: [ConfigModule, PrismaModule, NutritionModule],
  controllers: [ProfileController],
  providers: [ProfileService, AvatarService],
  exports: [ProfileService],
})
export class ProfileModule {}
