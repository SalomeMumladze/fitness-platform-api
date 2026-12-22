import { Injectable } from '@nestjs/common';

import {
  PlannerTaskStatus,
  PlannerTaskType,
  WorkoutSessionStatus,
} from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import { PlannerQueryDto } from '../dto/planner-query.dto';

import {
  addPlannerDays,
  formatPlannerDate,
  resolvePlannerDateRange,
} from '../utils/planner-date.utils';

import { PlannerOccurrenceService } from './planner-occurrence.service';

@Injectable()
export class PlannerStatisticsService {
  constructor(
    private readonly prisma: PrismaService,

    private readonly occurrenceService: PlannerOccurrenceService,
  ) {}

  async getStatistics(userId: string, query: PlannerQueryDto) {
    const { start, end, days } = resolvePlannerDateRange(query.from, query.to);

    const tasks = await this.prisma.plannerTask.findMany({
      where: {
        userId,
        type: PlannerTaskType.WORKOUT,
        scheduledDate: {
          gte: start,
          lt: end,
        },
      },

      select: {
        id: true,
        status: true,
        scheduledDate: true,

        sessions: {
          where: {
            userId,
            status: WorkoutSessionStatus.COMPLETED,
            deletedAt: null,
          },

          select: {
            durationSeconds: true,
          },
        },
      },
    });

    const pending = tasks.filter(
      (task) => task.status === PlannerTaskStatus.PENDING,
    ).length;

    const inProgress = tasks.filter(
      (task) => task.status === PlannerTaskStatus.IN_PROGRESS,
    ).length;

    const completed = tasks.filter(
      (task) => task.status === PlannerTaskStatus.COMPLETED,
    ).length;

    const skipped = tasks.filter(
      (task) => task.status === PlannerTaskStatus.SKIPPED,
    ).length;

    const total = tasks.length;

    const trainingDates = new Set(
      tasks
        .filter((task) => task.status !== PlannerTaskStatus.SKIPPED)
        .map((task) => formatPlannerDate(task.scheduledDate)),
    );

    const totalDurationSeconds = tasks.reduce(
      (total, task) =>
        total +
        task.sessions.reduce(
          (duration, session) => duration + (session.durationSeconds ?? 0),
          0,
        ),
      0,
    );

    const daily = Array.from({ length: days }, (_, index) => {
      const date = formatPlannerDate(addPlannerDays(start, index));

      const dayTasks = tasks.filter(
        (task) => formatPlannerDate(task.scheduledDate) === date,
      );

      return {
        date,
        total: dayTasks.length,

        pending: dayTasks.filter(
          (task) => task.status === PlannerTaskStatus.PENDING,
        ).length,

        inProgress: dayTasks.filter(
          (task) => task.status === PlannerTaskStatus.IN_PROGRESS,
        ).length,

        completed: dayTasks.filter(
          (task) => task.status === PlannerTaskStatus.COMPLETED,
        ).length,

        skipped: dayTasks.filter(
          (task) => task.status === PlannerTaskStatus.SKIPPED,
        ).length,
      };
    });

    return {
      from: query.from,
      to: query.to,

      total,
      pending,
      inProgress,
      completed,
      skipped,

      trainingDays: trainingDates.size,
      restDays: days - trainingDates.size,

      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,

      totalDurationSeconds,

      daily,
    };
  }
}
