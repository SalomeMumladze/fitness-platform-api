import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';

// Controllers

import { PlannerController } from './planner.controller';
import { PlannerStatisticsController } from './planner-statistics.controller';
import { PlannerRecurrenceController } from './planner-recurrence.controller';
import { PlannerSettingsController } from './planner-settings.controller';
import { PlannerNotesController } from './planner-notes.controller';
import { PlannerRemindersController } from './planner-reminders.controller';
import { PlannerBulkController } from './planner-bulk.controller';

// Services

import { PlannerService } from './services/planner.service';
import { PlannerStatisticsService } from './services/planner-statistics.service';
import { PlannerRecurrenceService } from './services/planner-recurrence.service';
import { PlannerOccurrenceService } from './services/planner-occurrence.service';
import { PlannerSettingsService } from './services/planner-settings.service';
import { PlannerNotesService } from './services/planner-notes.service';
import { PlannerReminderService } from './services/planner-reminder.service';
import { PlannerReminderProcessorService } from './services/planner-reminder-processor.service';
import { PlannerBulkService } from './services/planner-bulk.service';

@Module({
  imports: [NotificationsModule],
  controllers: [
    PlannerController,
    PlannerStatisticsController,
    PlannerRecurrenceController,
    PlannerSettingsController,
    PlannerNotesController,
    PlannerRemindersController,
    PlannerBulkController,
  ],

  providers: [
    PlannerService,
    PlannerStatisticsService,
    PlannerRecurrenceService,
    PlannerOccurrenceService,
    PlannerSettingsService,
    PlannerNotesService,
    PlannerReminderService,
    PlannerReminderProcessorService,
    PlannerBulkService,
  ],

  exports: [
    PlannerService,
    PlannerStatisticsService,
    PlannerRecurrenceService,
    PlannerOccurrenceService,
    PlannerSettingsService,
    PlannerNotesService,
    PlannerReminderService,
    PlannerBulkService,
  ],
})
export class PlannerModule {}
