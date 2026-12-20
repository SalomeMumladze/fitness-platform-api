import { Module } from '@nestjs/common';

import { RoutinesController } from './routines.controller';
import { RoutinesService } from './routines.service';
import { RoutineAnalyticsController } from './analytics/routine-analytics.controller';

import { RoutineAnalyticsService } from './analytics/routine-analytics.service';

@Module({
  controllers: [RoutinesController, RoutineAnalyticsController],
  providers: [RoutinesService, RoutineAnalyticsService],
  exports: [RoutinesService],
})
export class RoutinesModule {}
