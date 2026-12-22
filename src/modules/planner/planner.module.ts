import { Module } from '@nestjs/common';

import { PlannerController } from './planner.controller';

import { PlannerStatisticsController } from './planner-statistics.controller';

import { PlannerRecurrenceController } from './planner-recurrence.controller';

import { PlannerService } from './services/planner.service';
import { PlannerStatisticsService } from './services/planner-statistics.service';

import { PlannerRecurrenceService } from './services/planner-recurrence.service';

import { PlannerOccurrenceService } from './services/planner-occurrence.service';

@Module({
  controllers: [
    PlannerController,
    PlannerStatisticsController,
    PlannerRecurrenceController,
  ],

  providers: [
    PlannerService,
    PlannerStatisticsService,
    PlannerRecurrenceService,
    PlannerOccurrenceService,
  ],

  exports: [
    PlannerService,
    PlannerStatisticsService,
    PlannerRecurrenceService,
    PlannerOccurrenceService,
  ],
})
export class PlannerModule {}
