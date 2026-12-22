import { BadRequestException, Injectable } from '@nestjs/common';

import { PlannerNoteScope } from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import {
  PlannerNoteKeyDto,
  PlannerNotesQueryDto,
  UpsertPlannerNoteDto,
} from '../dto/planner-note.dto';

import {
  formatPlannerDate,
  parsePlannerDate,
} from '../utils/planner-date.utils';

import { MAX_PLANNER_ANALYTICS_RANGE_DAYS } from '../constants/planner.constants';

const DAY_MS = 86_400_000;

const plannerNoteSelect = {
  id: true,
  scope: true,
  date: true,
  content: true,
  createdAt: true,
  updatedAt: true,
} as const;

type PlannerNoteRecord = {
  id: string;
  scope: PlannerNoteScope;
  date: Date;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class PlannerNotesService {
  constructor(private readonly prisma: PrismaService) {}

  private resolveNoteDate(scope: PlannerNoteScope, value: string): Date {
    const date = parsePlannerDate(value);

    if (scope === PlannerNoteScope.WEEK) {
      const weekday = date.getUTCDay() || 7;

      date.setUTCDate(date.getUTCDate() - weekday + 1);
    }

    return date;
  }

  private mapNote(note: PlannerNoteRecord) {
    return {
      ...note,
      date: formatPlannerDate(note.date),
    };
  }

  async findAll(userId: string, query: PlannerNotesQueryDto) {
    const from = parsePlannerDate(query.from);
    const to = parsePlannerDate(query.to);

    const days = (to.getTime() - from.getTime()) / DAY_MS;

    if (days <= 0 || days > MAX_PLANNER_ANALYTICS_RANGE_DAYS) {
      throw new BadRequestException('Invalid planner notes date range.');
    }

    const weekStart = this.resolveNoteDate(PlannerNoteScope.WEEK, query.from);

    const notes = await this.prisma.plannerNote.findMany({
      where: {
        userId,

        OR: [
          {
            scope: PlannerNoteScope.DAY,
            date: {
              gte: from,
              lt: to,
            },
          },
          {
            scope: PlannerNoteScope.WEEK,
            date: {
              gte: weekStart,
              lt: to,
            },
          },
        ],
      },

      orderBy: [{ date: 'asc' }, { scope: 'asc' }],

      select: plannerNoteSelect,
    });

    return {
      from: query.from,
      to: query.to,
      total: notes.length,
      items: notes.map((note) => this.mapNote(note)),
    };
  }

  async findOne(userId: string, dto: PlannerNoteKeyDto) {
    const date = this.resolveNoteDate(dto.scope, dto.date);

    const note = await this.prisma.plannerNote.findUnique({
      where: {
        userId_scope_date: {
          userId,
          scope: dto.scope,
          date,
        },
      },

      select: plannerNoteSelect,
    });

    return note ? this.mapNote(note) : null;
  }

  async upsert(userId: string, dto: UpsertPlannerNoteDto) {
    const date = this.resolveNoteDate(dto.scope, dto.date);

    const content = dto.content.trim();

    if (!content) {
      throw new BadRequestException('Note content cannot be empty.');
    }

    const note = await this.prisma.plannerNote.upsert({
      where: {
        userId_scope_date: {
          userId,
          scope: dto.scope,
          date,
        },
      },

      create: {
        userId,
        scope: dto.scope,
        date,
        content,
      },

      update: {
        content,
      },

      select: plannerNoteSelect,
    });

    return this.mapNote(note);
  }

  async remove(userId: string, dto: PlannerNoteKeyDto) {
    const date = this.resolveNoteDate(dto.scope, dto.date);

    const result = await this.prisma.plannerNote.deleteMany({
      where: {
        userId,
        scope: dto.scope,
        date,
      },
    });

    return {
      scope: dto.scope,
      date: formatPlannerDate(date),
      deleted: result.count > 0,
    };
  }
}
