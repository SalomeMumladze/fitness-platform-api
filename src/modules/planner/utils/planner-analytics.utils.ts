import { BadRequestException } from '@nestjs/common';

import {
  DAY_MS,
  MAX_PLANNER_ANALYTICS_RANGE_DAYS,
} from '../constants/planner.constants';

import {
  addPlannerDays,
  formatPlannerDate,
  parsePlannerDate,
} from './planner-date.utils';

export function resolvePlannerAnalyticsRange(from: string, to: string) {
  const start = parsePlannerDate(from);
  const end = parsePlannerDate(to);

  const days = Math.round((end.getTime() - start.getTime()) / DAY_MS);

  if (days <= 0 || days > MAX_PLANNER_ANALYTICS_RANGE_DAYS) {
    throw new BadRequestException(
      `Analytics range must be between 1 and ${MAX_PLANNER_ANALYTICS_RANGE_DAYS} days.`,
    );
  }

  return { start, end, days };
}

export function getPlannerDateKeys(start: Date, days: number): string[] {
  return Array.from({ length: days }, (_, index) =>
    formatPlannerDate(addPlannerDays(start, index)),
  );
}

export function getPlannerWeekKey(value: string): string {
  const date = parsePlannerDate(value);

  const weekday = date.getUTCDay() || 7;

  return formatPlannerDate(addPlannerDays(date, 1 - weekday));
}

export function getPlannerMonthKey(value: string): string {
  return value.slice(0, 7);
}

export function calculatePercentage(value: number, total: number): number {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

export function calculateAverage(value: number, total: number): number {
  return total > 0 ? Math.round(value / total) : 0;
}

export function calculatePlannerStreaks(
  completedDates: string[],
  today: string,
) {
  const dates = [...new Set(completedDates)]
    .filter((date) => date <= today)
    .sort();

  let longestStreak = 0;
  let streak = 0;
  let previous: string | null = null;

  for (const date of dates) {
    const consecutive =
      previous !== null &&
      formatPlannerDate(addPlannerDays(parsePlannerDate(previous), 1)) === date;

    streak = consecutive ? streak + 1 : 1;

    longestStreak = Math.max(longestStreak, streak);

    previous = date;
  }

  const dateSet = new Set(dates);

  let cursor = parsePlannerDate(today);

  if (!dateSet.has(today)) {
    cursor = addPlannerDays(cursor, -1);
  }

  let currentStreak = 0;

  while (dateSet.has(formatPlannerDate(cursor))) {
    currentStreak++;
    cursor = addPlannerDays(cursor, -1);
  }

  return {
    currentStreak,
    longestStreak,
  };
}
