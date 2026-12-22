import { Injectable } from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';

import {
  PlannerTaskStatus,
  PlannerTaskType,
} from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import { PlannerExportDto } from '../dto/planner-export.dto';

import { MAX_PLANNER_RANGE_DAYS } from '../constants/planner.constants';

import { resolvePlannerAnalyticsRange } from '../utils/planner-analytics.utils';

import { addPlannerDays } from '../utils/planner-date.utils';

import { resolvePlannerScheduledAt } from '../utils/planner-time.utils';

import {
  escapeCalendarText,
  formatCalendarDate,
  formatCalendarDateTime,
  serializeCalendar,
} from '../utils/planner-calendar-export.utils';

import { PlannerSettingsService } from './planner-settings.service';

import { PlannerOccurrenceService } from './planner-occurrence.service';

const exportTaskSelect = {
  id: true,
  type: true,
  status: true,

  title: true,
  description: true,

  scheduledDate: true,
  scheduledTime: true,
  timezone: true,

  estimatedDurationMinutes: true,
  reminderMinutes: true,

  createdAt: true,
  updatedAt: true,

  routine: {
    select: {
      name: true,
    },
  },

  programEnrollment: {
    select: {
      program: {
        select: {
          name: true,
        },
      },
    },
  },
} satisfies Prisma.PlannerTaskSelect;

type ExportTask = Prisma.PlannerTaskGetPayload<{
  select: typeof exportTaskSelect;
}>;

@Injectable()
export class PlannerExportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: PlannerSettingsService,
    private readonly occurrences: PlannerOccurrenceService,
  ) {}

  private buildEvent(
    task: ExportTask,
    options: {
      timezone: string;
      defaultDuration: number;
      includeReminders: boolean;
      generatedAt: Date;
    },
  ): string[] {
    const isRestDay = task.type === PlannerTaskType.REST_DAY;

    const title =
      task.title || task.routine?.name || (isRestDay ? 'Rest day' : 'Workout');

    const descriptions = [
      task.description,

      `Status: ${task.status}`,

      task.programEnrollment
        ? `Program: ${task.programEnrollment.program.name}`
        : null,

      'Exported from FitTrack Pro',
    ].filter(Boolean);

    const lines = [
      'BEGIN:VEVENT',

      `UID:${task.id}@fittrack-pro`,

      `DTSTAMP:${formatCalendarDateTime(options.generatedAt)}`,

      `CREATED:${formatCalendarDateTime(task.createdAt)}`,

      `LAST-MODIFIED:${formatCalendarDateTime(task.updatedAt)}`,

      `SUMMARY:${escapeCalendarText(title)}`,

      `DESCRIPTION:${escapeCalendarText(descriptions.join('\n\n'))}`,

      'CLASS:PRIVATE',

      `CATEGORIES:${isRestDay ? 'REST' : 'FITNESS'}`,

      `TRANSP:${
        isRestDay || task.status === PlannerTaskStatus.SKIPPED
          ? 'TRANSPARENT'
          : 'OPAQUE'
      }`,

      `STATUS:${
        task.status === PlannerTaskStatus.SKIPPED ? 'CANCELLED' : 'CONFIRMED'
      }`,
    ];

    if (!isRestDay && task.scheduledTime) {
      const start = resolvePlannerScheduledAt(
        task.scheduledDate,
        task.scheduledTime,
        task.timezone ?? options.timezone,
      );

      const duration = task.estimatedDurationMinutes ?? options.defaultDuration;

      const end = new Date(start.getTime() + duration * 60_000);

      lines.push(
        `DTSTART:${formatCalendarDateTime(start)}`,

        `DTEND:${formatCalendarDateTime(end)}`,
      );
    } else {
      lines.push(
        `DTSTART;VALUE=DATE:${formatCalendarDate(task.scheduledDate)}`,

        `DTEND;VALUE=DATE:${formatCalendarDate(
          addPlannerDays(task.scheduledDate, 1),
        )}`,
      );
    }

    if (
      options.includeReminders &&
      !isRestDay &&
      task.scheduledTime &&
      task.status === PlannerTaskStatus.PENDING
    ) {
      for (const minutes of task.reminderMinutes) {
        lines.push(
          'BEGIN:VALARM',

          'ACTION:DISPLAY',

          `TRIGGER:-PT${minutes}M`,

          `DESCRIPTION:${escapeCalendarText(`Upcoming workout: ${title}`)}`,

          'END:VALARM',
        );
      }
    }

    lines.push('END:VEVENT');

    return lines;
  }

  async exportCalendar(userId: string, dto: PlannerExportDto) {
    const { start, end } = resolvePlannerAnalyticsRange(dto.from, dto.to);

    const settings = await this.settings.getSettings(userId);

    const includeCompleted = dto.includeCompleted !== 'false';

    const includeSkipped = dto.includeSkipped === 'true';

    const includeRestDays = dto.includeRestDays !== 'false';

    const includeReminders =
      dto.includeReminders !== 'false' && settings.remindersEnabled;

    const excludedStatuses: PlannerTaskStatus[] = [];

    if (!includeCompleted) {
      excludedStatuses.push(PlannerTaskStatus.COMPLETED);
    }

    if (!includeSkipped) {
      excludedStatuses.push(PlannerTaskStatus.SKIPPED);
    }

    let cursor = start;

    while (cursor < end) {
      const chunkEnd = new Date(
        Math.min(
          addPlannerDays(cursor, MAX_PLANNER_RANGE_DAYS).getTime(),

          end.getTime(),
        ),
      );

      await this.occurrences.synchronize(userId, cursor, chunkEnd);

      cursor = chunkEnd;
    }

    const tasks = await this.prisma.plannerTask.findMany({
      where: {
        userId,

        scheduledDate: {
          gte: start,
          lt: end,
        },

        ...(includeRestDays
          ? {}
          : {
              type: PlannerTaskType.WORKOUT,
            }),

        ...(excludedStatuses.length
          ? {
              status: {
                notIn: excludedStatuses,
              },
            }
          : {}),
      },

      orderBy: [{ scheduledDate: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],

      select: exportTaskSelect,
    });

    const generatedAt = new Date();

    const lines = [
      'BEGIN:VCALENDAR',

      'VERSION:2.0',

      'PRODID:-//FitTrack Pro//Workout Planner//EN',

      'CALSCALE:GREGORIAN',

      'METHOD:PUBLISH',

      'X-WR-CALNAME:FitTrack Pro Workouts',

      `X-WR-TIMEZONE:${settings.timezone}`,
    ];

    for (const task of tasks) {
      lines.push(
        ...this.buildEvent(task, {
          timezone: settings.timezone,

          defaultDuration: settings.defaultWorkoutDuration,

          includeReminders,

          generatedAt,
        }),
      );
    }

    lines.push('END:VCALENDAR');

    return {
      filename: `fittrack-workouts-${dto.from}-${dto.to}.ics`,

      content: serializeCalendar(lines),
    };
  }
}
