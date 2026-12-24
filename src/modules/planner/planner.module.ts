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
import { PlannerMuscleLoadController } from './planner-muscle-load.controller';
import { PlannerRecoveryController } from './planner-recovery.controller';
import { PlannerReadinessController } from './planner-readiness.controller';
import { PlannerProgramsController } from './planner-programs.controller';
import { PlannerProgramEnrollmentsController } from './planner-program-enrollments.controller';
import { PlannerInsightsController } from './planner-insights.controller';
import { PlannerExportController } from './planner-export.controller';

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
import { PlannerMuscleLoadService } from './services/planner-muscle-load.service';
import { PlannerRecoveryService } from './services/planner-recovery.service';
import { PlannerReadinessService } from './services/planner-readiness.service';
import { PlannerProgramService } from './services/planner-program.service';
import { PlannerProgramEnrollmentService } from './services/planner-program-enrollment.service';
import { PlannerInsightsService } from './services/planner-insights.service';
import { PlannerExportService } from './services/planner-export.service';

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
    PlannerMuscleLoadController,
    PlannerRecoveryController,
    PlannerReadinessController,
    PlannerProgramsController,
    PlannerProgramEnrollmentsController,
    PlannerInsightsController,
    PlannerExportController,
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
    PlannerMuscleLoadService,
    PlannerRecoveryService,
    PlannerReadinessService,
    PlannerProgramService,
    PlannerProgramEnrollmentService,
    PlannerInsightsService,
    PlannerExportService,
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
    PlannerMuscleLoadService,
    PlannerRecoveryService,
    PlannerReadinessService,
    PlannerProgramService,
    PlannerProgramEnrollmentService,
    PlannerInsightsService,
    PlannerExportService,
  ],
})
export class PlannerModule {}
