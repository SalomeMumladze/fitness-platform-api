import { BadRequestException } from '@nestjs/common';

import {
  DAY_MS,
  MAX_PLANNER_RANGE_DAYS,
  PLANNER_DATE_PATTERN,
} from '../constants/planner.constants';

export function parsePlannerDate(value: string): Date {
  if (!PLANNER_DATE_PATTERN.test(value)) {
    throw new BadRequestException('Date must use YYYY-MM-DD format.');
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new BadRequestException('Invalid calendar date.');
  }

  return date;
}

export function formatPlannerDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addPlannerDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function resolvePlannerDateRange(from: string, to: string) {
  const start = parsePlannerDate(from);
  const end = parsePlannerDate(to);

  const days = (end.getTime() - start.getTime()) / DAY_MS;

  if (days <= 0) {
    throw new BadRequestException('End date must be after start date.');
  }

  if (days > MAX_PLANNER_RANGE_DAYS) {
    throw new BadRequestException(
      `Date range cannot exceed ${MAX_PLANNER_RANGE_DAYS} days.`,
    );
  }

  return {
    start,
    end,
    days,
  };
}

export function parsePlannerWeekStart(value: string): Date {
  const date = parsePlannerDate(value);

  if (date.getUTCDay() !== 1) {
    throw new BadRequestException('Week start must be a Monday.');
  }

  return date;
}
