import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';

import { WorkoutSessionStatus } from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import { ExerciseHistoryQueryDto } from './dto/exercise-history-query.dto';

import {
  exerciseHistorySelect,
  mapExerciseHistory,
} from './mappers/exercise-history.mapper';

import {
  buildExerciseRoutinesSelect,
  mapExerciseRoutine,
} from './mappers/exercise-routines.mapper';
import { ExerciseProgressQueryDto } from './dto/exercise-progress-query.dto';

import {
  exerciseStatisticsSelect,
  mapExerciseStatisticsRecord,
} from './mappers/exercise-statistics.mapper';

import {
  calculateExerciseStatistics,
  groupByTrackingType,
} from './utils/calculate-exercise-statistics';

import { calculateExerciseProgress } from './utils/calculate-exercise-progress';

@Injectable()
export class ExerciseHistoryService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureExerciseAccess(
    exerciseId: string,
    userId: string,
  ): Promise<void> {
    const exercise = await this.prisma.exercise.findFirst({
      where: {
        id: exerciseId,
        deletedAt: null,
        isActive: true,

        OR: [{ ownerId: null }, { ownerId: userId }],
      },

      select: {
        id: true,
      },
    });

    if (!exercise) {
      throw new NotFoundException('Exercise not found.');
    }
  }

  private buildHistoryWhere(
    exerciseId: string,
    userId: string,
    query: ExerciseProgressQueryDto,
  ): Prisma.WorkoutSessionExerciseWhereInput {
    const from = query.from ? new Date(query.from) : undefined;

    const to = query.to ? new Date(query.to) : undefined;

    if (from && to && from >= to) {
      throw new BadRequestException('Invalid date range.');
    }

    return {
      exerciseId,

      ...(query.trackingType && {
        trackingType: query.trackingType,
      }),

      session: {
        userId,
        status: WorkoutSessionStatus.COMPLETED,
        deletedAt: null,

        completedAt: {
          not: null,
          ...(from && { gte: from }),
          ...(to && { lt: to }),
        },
      },

      sets: {
        some: {
          isCompleted: true,
        },
      },
    };
  }

  private async findStatisticsRecords(
    exerciseId: string,
    userId: string,
    query: ExerciseProgressQueryDto,
  ) {
    await this.ensureExerciseAccess(exerciseId, userId);

    const where = this.buildHistoryWhere(exerciseId, userId, query);

    const records = await this.prisma.workoutSessionExercise.findMany({
      where,
      select: exerciseStatisticsSelect,
    });

    return records.map(mapExerciseStatisticsRecord);
  }

  async findStatistics(
    exerciseId: string,
    userId: string,
    query: ExerciseProgressQueryDto,
  ) {
    const records = await this.findStatisticsRecords(exerciseId, userId, query);

    const groups = groupByTrackingType(records);

    const workoutIds = new Set(records.map((record) => record.session.id));

    if (query.trackingType && !groups.has(query.trackingType)) {
      groups.set(query.trackingType, []);
    }

    const items = Array.from(groups, ([trackingType, group]) =>
      calculateExerciseStatistics(trackingType, group),
    ).sort((a, b) => a.trackingType.localeCompare(b.trackingType));

    return {
      exerciseId,

      totalWorkouts: workoutIds.size,

      totalSets: records.reduce(
        (total, record) => total + record.sets.length,
        0,
      ),

      items,
    };
  }

  async findProgress(
    exerciseId: string,
    userId: string,
    query: ExerciseProgressQueryDto,
  ) {
    const to = query.to ? new Date(query.to) : new Date();

    const from = query.from
      ? new Date(query.from)
      : new Date(to.getTime() - 90 * 24 * 60 * 60 * 1000);

    const rangeDays = (to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000);

    if (!Number.isFinite(rangeDays) || rangeDays <= 0 || rangeDays > 366) {
      throw new BadRequestException(
        'Progress date range must be between 0 and 366 days.',
      );
    }

    const records = await this.findStatisticsRecords(exerciseId, userId, {
      ...query,
      from: from.toISOString(),
      to: to.toISOString(),
    });

    const groups = groupByTrackingType(records);

    if (query.trackingType && !groups.has(query.trackingType)) {
      groups.set(query.trackingType, []);
    }

    return {
      exerciseId,

      from,
      to,

      items: Array.from(groups, ([trackingType, group]) => ({
        trackingType,

        points: calculateExerciseProgress(trackingType, group),
      })).sort((a, b) => a.trackingType.localeCompare(b.trackingType)),
    };
  }

  async findHistory(
    exerciseId: string,
    userId: string,
    query: ExerciseHistoryQueryDto,
  ) {
    await this.ensureExerciseAccess(exerciseId, userId);

    const { page = 1, limit = 10 } = query;

    const where = this.buildHistoryWhere(exerciseId, userId, query);

    const [records, total] = await this.prisma.$transaction(
      [
        this.prisma.workoutSessionExercise.findMany({
          where,

          orderBy: [
            {
              session: {
                completedAt: 'desc',
              },
            },
            {
              id: 'desc',
            },
          ],

          skip: (page - 1) * limit,
          take: limit,

          select: exerciseHistorySelect,
        }),

        this.prisma.workoutSessionExercise.count({
          where,
        }),
      ],

      {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );

    const totalPages = Math.ceil(total / limit);

    return {
      items: records.map(mapExerciseHistory),

      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  async findRoutines(exerciseId: string, userId: string) {
    await this.ensureExerciseAccess(exerciseId, userId);

    const routines = await this.prisma.workoutRoutine.findMany({
      where: {
        userId,
        deletedAt: null,

        exercises: {
          some: {
            exerciseId,
          },
        },
      },

      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],

      select: buildExerciseRoutinesSelect(exerciseId),
    });

    return {
      total: routines.length,
      items: routines.map(mapExerciseRoutine),
    };
  }
}
