import { Injectable } from '@nestjs/common';

import { PlannerQueryDto } from '../dto/planner-query.dto';

import { PlannerStatisticsService } from './planner-statistics.service';

import { PlannerMuscleLoadService } from './planner-muscle-load.service';

import { PlannerRecoveryService } from './planner-recovery.service';

import { PlannerProgramEnrollmentService } from './planner-program-enrollment.service';

import { PlannerSettingsService } from './planner-settings.service';

export interface Insight {
  id: string;

  type:
    | 'MISSED_WORKOUT'
    | 'CONSECUTIVE_TRAINING'
    | 'MUSCLE_IMBALANCE'
    | 'TRAINING_CONSISTENCY'
    | 'RECOVERY'
    | 'EMPTY_WEEK'
    | 'PROGRAM_PROGRESS'
    | 'READINESS';

  severity: 'INFO' | 'SUCCESS' | 'WARNING';

  title: string;
  description: string;

  muscleIds?: string[];

  action?: {
    type:
      | 'OPEN_CALENDAR'
      | 'OPEN_ANALYTICS'
      | 'OPEN_RECOVERY'
      | 'OPEN_PROGRAM'
      | 'OPEN_READINESS';

    resourceId?: string;
  };
}

@Injectable()
export class PlannerInsightsService {
  constructor(
    private readonly statistics: PlannerStatisticsService,
    private readonly muscleLoad: PlannerMuscleLoadService,
    private readonly recovery: PlannerRecoveryService,
    private readonly enrollments: PlannerProgramEnrollmentService,
    private readonly settings: PlannerSettingsService,
  ) {}

  async getInsights(userId: string, query: PlannerQueryDto) {
    const settings = await this.settings.getSettings(userId);

    if (!settings.showInsights) {
      return {
        from: query.from,
        to: query.to,
        generatedAt: new Date(),
        enabled: false,
        total: 0,
        items: [],
      };
    }

    // Run calendar-dependent services sequentially
    // to avoid concurrent recurrence generation.

    const statistics = await this.statistics.getStatistics(userId, query);

    const muscleLoad = await this.muscleLoad.getMuscleLoad(userId, query);

    const [recovery, enrollments] = await Promise.all([
      this.recovery.getRecovery(userId),

      this.enrollments.findAll(userId),
    ]);

    const insights: Insight[] = [];

    // Empty schedule

    if (statistics.total === 0) {
      insights.push({
        id: 'empty-schedule',
        type: 'EMPTY_WEEK',
        severity: 'INFO',

        title: 'Plan your next workout',

        description: 'There are no workouts scheduled for the selected period.',

        action: {
          type: 'OPEN_CALENDAR',
        },
      });
    }

    // Missed workouts

    if (statistics.missed > 0) {
      insights.push({
        id: 'missed-workouts',
        type: 'MISSED_WORKOUT',
        severity: 'WARNING',

        title: 'Review missed workouts',

        description:
          `You have ${statistics.missed} missed workout(s). ` +
          'Consider rescheduling or skipping them based on your availability.',

        action: {
          type: 'OPEN_CALENDAR',
        },
      });
    }

    // Training consistency

    const resolvedWorkouts =
      statistics.completed + statistics.skipped + statistics.missed;

    const consistency = resolvedWorkouts
      ? Math.round((statistics.completed / resolvedWorkouts) * 100)
      : 0;

    if (resolvedWorkouts >= 3 && consistency >= 80) {
      insights.push({
        id: 'training-consistency',
        type: 'TRAINING_CONSISTENCY',
        severity: 'SUCCESS',

        title: 'Great training consistency',

        description: `You completed ${consistency}% of your resolved or missed workouts.`,

        action: {
          type: 'OPEN_ANALYTICS',
        },
      });
    }

    // Consecutive training days

    if (statistics.currentStreak >= 4) {
      insights.push({
        id: 'consecutive-training',
        type: 'CONSECUTIVE_TRAINING',
        severity: 'INFO',

        title: 'Review your recovery',

        description:
          `You have trained for ${statistics.currentStreak} consecutive scheduled days. ` +
          'Consider your training intensity, sleep and recovery before your next session.',

        action: {
          type: 'OPEN_RECOVERY',
        },
      });
    }

    // Muscle distribution

    if (settings.showMuscleLoad) {
      const trained = muscleLoad.items.filter((item) => item.completedLoad > 0);

      const totalLoad = trained.reduce(
        (sum, item) => sum + item.completedLoad,
        0,
      );

      const mostLoaded = [...trained].sort(
        (a, b) => b.completedLoad - a.completedLoad,
      )[0];

      if (
        mostLoaded &&
        trained.length >= 3 &&
        totalLoad >= 20 &&
        mostLoaded.completedLoad / totalLoad >= 0.4
      ) {
        insights.push({
          id: 'muscle-load-distribution',
          type: 'MUSCLE_IMBALANCE',
          severity: 'INFO',

          title: 'Review muscle load distribution',

          description:
            `${mostLoaded.name} accounts for a large share of your recorded muscle load. ` +
            'Review whether this matches your training goals.',

          muscleIds: [mostLoaded.muscleId],

          action: {
            type: 'OPEN_ANALYTICS',
          },
        });
      }
    }

    // Recovery estimate

    if (settings.showRecovery) {
      const recovering = recovery.items.filter(
        (item) => item.status === 'RECOVERING',
      );

      if (recovering.length > 0) {
        insights.push({
          id: 'muscle-recovery',
          type: 'RECOVERY',
          severity: 'INFO',

          title: 'Recent muscle activity',

          description:
            `${recovering.length} muscle groups are within the estimated recovery window. ` +
            'This is a time-based estimate, not a measurement of physical recovery.',

          muscleIds: recovering.map((item) => item.muscleId),

          action: {
            type: 'OPEN_RECOVERY',
          },
        });
      }
    }

    // Daily readiness

    if (!recovery.readiness) {
      insights.push({
        id: 'readiness-check-in',
        type: 'READINESS',
        severity: 'INFO',

        title: 'Complete your daily check-in',

        description:
          'Record your energy, sleep quality, soreness and stress to track how you feel.',

        action: {
          type: 'OPEN_READINESS',
        },
      });
    } else if (recovery.readiness.level === 'LOW') {
      insights.push({
        id: 'low-readiness',
        type: 'READINESS',
        severity: 'WARNING',

        title: 'Your readiness score is low',

        description:
          'Your self-reported wellness score is lower today. Consider adjusting your planned workout based on how you feel.',

        action: {
          type: 'OPEN_READINESS',
        },
      });
    }

    // Training program progress

    const activePrograms = enrollments.items.filter(
      (item) => item.status === 'ACTIVE',
    );

    for (const enrollment of activePrograms) {
      const { progress, program } = enrollment;

      if (progress.percentage >= 75) {
        insights.push({
          id: `program-progress:${enrollment.id}`,

          type: 'PROGRAM_PROGRESS',
          severity: 'SUCCESS',

          title: 'Program milestone reached',

          description: `You have completed ${progress.percentage}% of ${program.name}.`,

          action: {
            type: 'OPEN_PROGRAM',

            resourceId: enrollment.programId,
          },
        });
      }
    }

    const priority = {
      WARNING: 0,
      SUCCESS: 1,
      INFO: 2,
    };

    insights.sort((a, b) => priority[a.severity] - priority[b.severity]);

    return {
      from: query.from,
      to: query.to,

      enabled: true,
      generatedAt: new Date(),

      total: insights.length,

      summary: {
        warnings: insights.filter((item) => item.severity === 'WARNING').length,

        successes: insights.filter((item) => item.severity === 'SUCCESS')
          .length,

        information: insights.filter((item) => item.severity === 'INFO').length,
      },

      items: insights,
    };
  }
}
