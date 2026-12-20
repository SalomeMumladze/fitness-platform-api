import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { Prisma } from '../../../../generated/prisma/client';

import { WorkoutSessionStatus } from '../../../../generated/prisma/enums';

import { PrismaService } from '../../../../prisma/prisma.service';

import { RoutineProgressQueryDto } from './dto/routine-progress-query.dto';

import { routineAnalyticsSelect } from './routine-analytics.select';

import type {
  RoutineProgress,
  RoutineProgressPoint,
  RoutineStatistics,
} from './types/routine-analytics.types';

import {
  calculateRoutineMetrics,
  roundMetric,
} from './utils/calculate-routine-metrics';

const DAY_MS = 24 * 60 * 60 * 1000;

const DEFAULT_PROGRESS_DAYS = 90;
const MAX_PROGRESS_DAYS = 366;

@Injectable()
export class RoutineAnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertRoutineAccess(
    routineId: string,
    userId: string,
  ): Promise<void> {
    const routine = await this.prisma.workoutRoutine.findFirst({
      where: {
        id: routineId,
        userId,
        deletedAt: null,
      },

      select: {
        id: true,
      },
    });

    if (!routine) {
      throw new NotFoundException('Workout routine not found.');
    }
  }

  private buildSessionWhere(
    routineId: string,
    userId: string,
  ): Prisma.WorkoutSessionWhereInput {
    return {
      routineId,
      userId,

      status: WorkoutSessionStatus.COMPLETED,

      deletedAt: null,

      completedAt: {
        not: null,
      },
    };
  }

  private resolveDateRange(query: RoutineProgressQueryDto) {
    const to = query.to ? new Date(query.to) : new Date();

    const from = query.from
      ? new Date(query.from)
      : new Date(to.getTime() - DEFAULT_PROGRESS_DAYS * DAY_MS);

    if (
      !Number.isFinite(from.getTime()) ||
      !Number.isFinite(to.getTime()) ||
      from >= to
    ) {
      throw new BadRequestException('Invalid date range.');
    }

    if (to.getTime() - from.getTime() > MAX_PROGRESS_DAYS * DAY_MS) {
      throw new BadRequestException(
        `Progress date range cannot exceed ${MAX_PROGRESS_DAYS} days.`,
      );
    }

    return { from, to };
  }

  async getStatistics(
    routineId: string,
    userId: string,
  ): Promise<RoutineStatistics> {
    await this.assertRoutineAccess(routineId, userId);

    const sessions = await this.prisma.workoutSession.findMany({
      where: this.buildSessionWhere(routineId, userId),

      orderBy: [{ completedAt: 'asc' }, { id: 'asc' }],

      select: routineAnalyticsSelect,
    });

    const statistics: RoutineStatistics = {
      routineId,

      totalWorkouts: sessions.length,
      workoutsWithCompletedSets: 0,

      completedExerciseCount: 0,
      completedSetCount: 0,

      totalDurationSeconds: 0,
      averageDurationSeconds: null,
      maxDurationSeconds: null,

      totalReps: 0,
      totalVolume: 0,

      averageVolume: null,
      bestVolume: null,

      totalDistanceMeters: 0,
      totalExerciseDurationSeconds: 0,

      firstPerformedAt: sessions[0]?.completedAt?.toISOString() ?? null,

      lastPerformedAt: sessions.at(-1)?.completedAt?.toISOString() ?? null,
    };

    let durationCount = 0;
    let volumeWorkoutCount = 0;

    for (const session of sessions) {
      const metrics = calculateRoutineMetrics(session.exercises);

      if (session.durationSeconds !== null) {
        durationCount += 1;

        statistics.totalDurationSeconds += session.durationSeconds;

        statistics.maxDurationSeconds = Math.max(
          statistics.maxDurationSeconds ?? 0,
          session.durationSeconds,
        );
      }

      if (metrics.completedSetCount > 0) {
        statistics.workoutsWithCompletedSets += 1;
      }

      const hasVolumeSets = session.exercises.some(
        (exercise) =>
          (exercise.trackingType === 'WEIGHT_REPS' ||
            exercise.trackingType === 'WEIGHTED_BODYWEIGHT') &&
          exercise.sets.some((set) => set.weight !== null && set.reps !== null),
      );

      if (hasVolumeSets) {
        volumeWorkoutCount += 1;

        statistics.bestVolume = Math.max(
          statistics.bestVolume ?? 0,
          metrics.totalVolume,
        );
      }

      statistics.completedExerciseCount += metrics.completedExerciseCount;

      statistics.completedSetCount += metrics.completedSetCount;

      statistics.totalReps += metrics.totalReps;

      statistics.totalVolume += metrics.totalVolume;

      statistics.totalDistanceMeters += metrics.totalDistanceMeters;

      statistics.totalExerciseDurationSeconds +=
        metrics.totalExerciseDurationSeconds;
    }

    statistics.totalVolume = roundMetric(statistics.totalVolume);

    statistics.totalDistanceMeters = roundMetric(
      statistics.totalDistanceMeters,
    );

    if (durationCount > 0) {
      statistics.averageDurationSeconds = Math.round(
        statistics.totalDurationSeconds / durationCount,
      );
    }

    if (volumeWorkoutCount > 0) {
      statistics.averageVolume = roundMetric(
        statistics.totalVolume / volumeWorkoutCount,
      );
    }

    return statistics;
  }

  async getProgress(
    routineId: string,
    userId: string,
    query: RoutineProgressQueryDto,
  ): Promise<RoutineProgress> {
    await this.assertRoutineAccess(routineId, userId);

    const { from, to } = this.resolveDateRange(query);

    const sessions = await this.prisma.workoutSession.findMany({
      where: {
        ...this.buildSessionWhere(routineId, userId),

        completedAt: {
          gte: from,
          lt: to,
        },
      },

      orderBy: [{ completedAt: 'asc' }, { id: 'asc' }],

      select: routineAnalyticsSelect,
    });

    const points: RoutineProgressPoint[] = [];

    for (const session of sessions) {
      if (!session.completedAt) {
        continue;
      }

      const metrics = calculateRoutineMetrics(session.exercises);

      points.push({
        sessionId: session.id,
        name: session.name,

        completedAt: session.completedAt.toISOString(),

        durationSeconds: session.durationSeconds,

        ...metrics,
      });
    }

    return {
      routineId,

      from: from.toISOString(),
      to: to.toISOString(),

      points,
    };
  }
}
