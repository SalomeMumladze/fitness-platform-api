import { Injectable } from '@nestjs/common';

import {
  PlannerTaskStatus,
  PlannerTaskType,
  WorkoutSessionStatus,
} from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import { PlannerQueryDto } from '../dto/planner-query.dto';

import {
  type PlannerDailyStatistics,
  type PlannerHeatmapItem,
  type PlannerPeriodStatistics,
  type PlannerRoutineStatistics,
  type PlannerStatisticsCounters,
  type PlannerWeekdayStatistics,
} from '../types/planner-statistics.types';

import {
  formatPlannerDate,
  parsePlannerDate,
  addPlannerDays,
} from '../utils/planner-date.utils';

import {
  calculateAverage,
  calculatePercentage,
  calculatePlannerStreaks,
  getPlannerDateKeys,
  getPlannerMonthKey,
  getPlannerWeekKey,
  resolvePlannerAnalyticsRange,
} from '../utils/planner-analytics.utils';

import {
  getPlannerToday,
  isPlannerTaskMissed,
} from '../utils/planner-time.utils';

import { PlannerSettingsService } from './planner-settings.service';
import { PlannerOccurrenceService } from './planner-occurrence.service';

@Injectable()
export class PlannerStatisticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: PlannerSettingsService,
    private readonly occurrences: PlannerOccurrenceService,
  ) {}

  private createCounters(): PlannerStatisticsCounters {
    return {
      total: 0,

      pending: 0,
      inProgress: 0,
      completed: 0,
      skipped: 0,
      missed: 0,

      explicitRestDays: 0,

      estimatedDurationMinutes: 0,
      actualDurationSeconds: 0,
      completedSessions: 0,
    };
  }

  private createDailyStatistics(
    date: string,
  ): PlannerDailyStatistics {
    return {
      date,

      ...this.createCounters(),

      completionRate: 0,
      heatmapLevel: 0,
    };
  }

  private getHeatmapLevel(
    completed: number,
  ): number {
    return Math.min(
      4,
      Math.max(0, completed),
    );
  }

  private addCounters(
    target: PlannerStatisticsCounters,
    source: PlannerStatisticsCounters,
  ): void {
    target.total += source.total;

    target.pending += source.pending;
    target.inProgress += source.inProgress;
    target.completed += source.completed;
    target.skipped += source.skipped;
    target.missed += source.missed;

    target.explicitRestDays +=
      source.explicitRestDays;

    target.estimatedDurationMinutes +=
      source.estimatedDurationMinutes;

    target.actualDurationSeconds +=
      source.actualDurationSeconds;

    target.completedSessions +=
      source.completedSessions;
  }

  private groupPeriods(
    daily: PlannerDailyStatistics[],
    getKey: (date: string) => string,
  ): PlannerPeriodStatistics[] {
    const groups = new Map<
      string,
      PlannerPeriodStatistics
    >();

    for (const day of daily) {
      const period = getKey(day.date);

      const group = groups.get(period) ?? {
        period,

        ...this.createCounters(),

        completionRate: 0,
        trainingDays: 0,
        completedTrainingDays: 0,
      };

      this.addCounters(group, day);

      if (day.total > day.skipped) {
        group.trainingDays++;
      }

      if (day.completed > 0) {
        group.completedTrainingDays++;
      }

      groups.set(period, group);
    }

    return [...groups.values()].map(
      (group) => ({
        ...group,

        completionRate: calculatePercentage(
          group.completed,
          group.total,
        ),
      }),
    );
  }

  private groupWeekdays(
    daily: PlannerDailyStatistics[],
  ): PlannerWeekdayStatistics[] {
    const weekdays = Array.from(
      { length: 7 },
      (_, index) => ({
        weekday: index + 1,
        total: 0,
        completed: 0,
        missed: 0,
        durationSeconds: 0,
      }),
    );

    for (const day of daily) {
      const weekday =
        parsePlannerDate(day.date).getUTCDay() || 7;

      const group = weekdays[weekday - 1];

      group.total += day.total;
      group.completed += day.completed;
      group.missed += day.missed;

      group.durationSeconds +=
        day.actualDurationSeconds;
    }

    return weekdays;
  }

  async getStatistics(
    userId: string,
    query: PlannerQueryDto,
  ) {
    const { start, end, days } =
      resolvePlannerAnalyticsRange(
        query.from,
        query.to,
      );

    const settings =
      await this.settings.getSettings(userId);

    const now = new Date();

    const today = getPlannerToday(
      settings.timezone,
    );

    // Materialize recurring workouts in bounded chunks.

    let cursor = start;

    while (cursor.getTime() < end.getTime()) {
      const chunkEnd = new Date(
        Math.min(
          addPlannerDays(cursor, 42).getTime(),
          end.getTime(),
        ),
      );

      await this.occurrences.synchronize(
        userId,
        cursor,
        chunkEnd,
      );

      cursor = chunkEnd;
    }

    const tasks =
      await this.prisma.plannerTask.findMany({
        where: {
          userId,

          scheduledDate: {
            gte: start,
            lt: end,
          },
        },

        orderBy: [
          { scheduledDate: 'asc' },
          { sortOrder: 'asc' },
          { id: 'asc' },
        ],

        select: {
          id: true,
          type: true,
          status: true,
          title: true,

          routineId: true,

          scheduledDate: true,
          scheduledTime: true,
          timezone: true,

          estimatedDurationMinutes: true,

          routine: {
            select: {
              id: true,
              name: true,
            },
          },

          sessions: {
            where: {
              userId,

              status:
                WorkoutSessionStatus.COMPLETED,

              deletedAt: null,
            },

            select: {
              id: true,
              durationSeconds: true,
            },
          },
        },
      });

    const dateKeys = getPlannerDateKeys(
      start,
      days,
    );

    const dailyMap = new Map(
      dateKeys.map((date) => [
        date,
        this.createDailyStatistics(date),
      ]),
    );

    const routineMap = new Map<
      string,
      PlannerRoutineStatistics
    >();

    const explicitRestDates = new Set<string>();

    for (const task of tasks) {
      const date = formatPlannerDate(
        task.scheduledDate,
      );

      const day = dailyMap.get(date);

      if (!day) {
        continue;
      }

      if (
        task.type === PlannerTaskType.REST_DAY
      ) {
        if (
          task.status !== PlannerTaskStatus.SKIPPED
        ) {
          explicitRestDates.add(date);
          day.explicitRestDays = 1;
        }

        continue;
      }

      const durationSeconds =
        task.sessions.reduce(
          (total, session) =>
            total + (session.durationSeconds ?? 0),
          0,
        );

      const estimatedMinutes =
        task.estimatedDurationMinutes ?? 0;

      const missed =
        task.status === PlannerTaskStatus.PENDING &&
        isPlannerTaskMissed(
          task.scheduledDate,
          task.scheduledTime,
          task.timezone ?? settings.timezone,
          now,
        );

      day.total++;

      day.estimatedDurationMinutes +=
        estimatedMinutes;

      day.actualDurationSeconds +=
        durationSeconds;

      day.completedSessions +=
        task.sessions.length;

      switch (task.status) {
        case PlannerTaskStatus.PENDING:
          day.pending++;
          break;

        case PlannerTaskStatus.IN_PROGRESS:
          day.inProgress++;
          break;

        case PlannerTaskStatus.COMPLETED:
          day.completed++;
          break;

        case PlannerTaskStatus.SKIPPED:
          day.skipped++;
          break;
      }

      if (missed) {
        day.missed++;
      }

      const routineKey =
        task.routineId ?? `deleted:${task.title}`;

      const routine =
        routineMap.get(routineKey) ?? {
          routineId: task.routineId,

          name:
            task.routine?.name ?? task.title,

          total: 0,
          completed: 0,
          skipped: 0,
          missed: 0,

          estimatedDurationMinutes: 0,
          actualDurationSeconds: 0,

          completionRate: 0,
        };

      routine.total++;

      routine.estimatedDurationMinutes +=
        estimatedMinutes;

      routine.actualDurationSeconds +=
        durationSeconds;

      if (
        task.status === PlannerTaskStatus.COMPLETED
      ) {
        routine.completed++;
      }

      if (
        task.status === PlannerTaskStatus.SKIPPED
      ) {
        routine.skipped++;
      }

      if (missed) {
        routine.missed++;
      }

      routineMap.set(
        routineKey,
        routine,
      );
    }

    const daily = [...dailyMap.values()].map(
      (day) => ({
        ...day,

        completionRate: calculatePercentage(
          day.completed,
          day.total,
        ),

        heatmapLevel: this.getHeatmapLevel(
          day.completed,
        ),
      }),
    );

    const summary = this.createCounters();

    for (const day of daily) {
      this.addCounters(summary, day);
    }

    const trainingDays = daily.filter(
      (day) => day.total > day.skipped,
    ).length;

    const completedTrainingDays = daily.filter(
      (day) => day.completed > 0,
    ).length;

    const emptyDays = daily.filter(
      (day) =>
        day.total === 0 &&
        day.explicitRestDays === 0,
    ).length;

    const elapsedDays = daily.filter(
      (day) => day.date <= today,
    );

    const elapsedWorkouts = elapsedDays.reduce(
      (total, day) => total + day.total,
      0,
    );

    const elapsedCompleted = elapsedDays.reduce(
      (total, day) => total + day.completed,
      0,
    );

    const completedDates = daily
      .filter((day) => day.completed > 0)
      .map((day) => day.date);

    const streaks = calculatePlannerStreaks(
      completedDates,
      today,
    );

    const weekly = this.groupPeriods(
      daily,
      getPlannerWeekKey,
    );

    const monthly = this.groupPeriods(
      daily,
      getPlannerMonthKey,
    );

    const weekdays = this.groupWeekdays(daily);

    const routines = [...routineMap.values()]
      .map((routine) => ({
        ...routine,

        completionRate: calculatePercentage(
          routine.completed,
          routine.total,
        ),
      }))
      .sort(
        (a, b) =>
          b.total - a.total ||
          a.name.localeCompare(b.name),
      );

    const heatmap: PlannerHeatmapItem[] =
      daily.map((day) => ({
        date: day.date,

        count: day.completed,

        durationSeconds:
          day.actualDurationSeconds,

        level: day.heatmapLevel,
      }));

    const bestDay = [...daily]
      .filter((day) => day.completed > 0)
      .sort(
        (a, b) =>
          b.completed - a.completed ||
          b.actualDurationSeconds -
            a.actualDurationSeconds,
      )[0] ?? null;

    return {
      from: query.from,
      to: query.to,

      timezone: settings.timezone,

      // Backward-compatible fields

      total: summary.total,

      pending: summary.pending,
      inProgress: summary.inProgress,
      completed: summary.completed,
      skipped: summary.skipped,

      trainingDays,

      restDays: days - trainingDays,

      completionRate: calculatePercentage(
        summary.completed,
        summary.total,
      ),

      totalDurationSeconds:
        summary.actualDurationSeconds,

      // Advanced statistics

      missed: summary.missed,

      upcoming:
        summary.pending - summary.missed,

      completedTrainingDays,

      explicitRestDays:
        explicitRestDates.size,

      emptyDays,

      elapsedCompletionRate:
        calculatePercentage(
          elapsedCompleted,
          elapsedWorkouts,
        ),

      estimatedDurationMinutes:
        summary.estimatedDurationMinutes,

      actualDurationSeconds:
        summary.actualDurationSeconds,

      completedSessions:
        summary.completedSessions,

      averageWorkoutDurationSeconds:
        calculateAverage(
          summary.actualDurationSeconds,
          summary.completedSessions,
        ),

      averageWorkoutsPerWeek:
        Math.round(
          (summary.total / days) * 70,
        ) / 10,

      currentStreak:
        streaks.currentStreak,

      longestStreak:
        streaks.longestStreak,

      bestDay,

      daily,
      weekly,
      monthly,
      weekdays,
      routines,
      heatmap,
    };
  }
}