import { BadRequestException, Injectable } from '@nestjs/common';

import { PrismaService } from '../../../prisma/prisma.service';

import { UpsertPlannerReadinessDto } from '../dto/planner-readiness.dto';

import { PlannerQueryDto } from '../dto/planner-query.dto';

import {
  formatPlannerDate,
  parsePlannerDate,
} from '../utils/planner-date.utils';

import { resolvePlannerAnalyticsRange } from '../utils/planner-analytics.utils';

import {
  calculateReadinessScore,
  getReadinessLevel,
} from '../utils/planner-recovery.utils';

import { getPlannerToday } from '../utils/planner-time.utils';

import { PlannerSettingsService } from './planner-settings.service';

interface ReadinessRecord {
  id: string;
  date: Date;

  energy: number;
  sleepQuality: number;
  soreness: number;
  stress: number;

  sleepHours: number | null;
  notes: string | null;

  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class PlannerReadinessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: PlannerSettingsService,
  ) {}

  private mapReadiness(record: ReadinessRecord) {
    const score = calculateReadinessScore(record);

    return {
      id: record.id,

      date: formatPlannerDate(record.date),

      energy: record.energy,
      sleepQuality: record.sleepQuality,
      soreness: record.soreness,
      stress: record.stress,

      sleepHours: record.sleepHours,
      notes: record.notes,

      score,
      level: getReadinessLevel(score),

      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  async findAll(userId: string, query: PlannerQueryDto) {
    const { start, end } = resolvePlannerAnalyticsRange(query.from, query.to);

    const records = await this.prisma.plannerReadiness.findMany({
      where: {
        userId,

        date: {
          gte: start,
          lt: end,
        },
      },

      orderBy: {
        date: 'asc',
      },
    });

    const items = records.map((record) => this.mapReadiness(record));

    return {
      from: query.from,
      to: query.to,

      total: items.length,

      averageScore: items.length
        ? Math.round(
            items.reduce((sum, item) => sum + item.score, 0) / items.length,
          )
        : null,

      items,
    };
  }

  async findOne(userId: string, value: string) {
    const date = parsePlannerDate(value);

    const record = await this.prisma.plannerReadiness.findUnique({
      where: {
        userId_date: {
          userId,
          date,
        },
      },
    });

    return record ? this.mapReadiness(record) : null;
  }

  async getToday(userId: string) {
    const settings = await this.settings.getSettings(userId);

    return this.findOne(userId, getPlannerToday(settings.timezone));
  }

  async upsert(userId: string, dto: UpsertPlannerReadinessDto) {
    const date = parsePlannerDate(dto.date);

    const settings = await this.settings.getSettings(userId);

    const today = getPlannerToday(settings.timezone);

    if (formatPlannerDate(date) > today) {
      throw new BadRequestException(
        'Readiness cannot be recorded for a future date.',
      );
    }

    const data = {
      energy: dto.energy,
      sleepQuality: dto.sleepQuality,
      soreness: dto.soreness,
      stress: dto.stress,

      sleepHours: dto.sleepHours ?? null,

      notes: dto.notes?.trim() || null,
    };

    const record = await this.prisma.plannerReadiness.upsert({
      where: {
        userId_date: {
          userId,
          date,
        },
      },

      create: {
        userId,
        date,
        ...data,
      },

      update: data,
    });

    return this.mapReadiness(record);
  }

  async remove(userId: string, value: string) {
    const date = parsePlannerDate(value);

    const result = await this.prisma.plannerReadiness.deleteMany({
      where: {
        userId,
        date,
      },
    });

    return {
      date: formatPlannerDate(date),
      deleted: result.count > 0,
    };
  }
}
