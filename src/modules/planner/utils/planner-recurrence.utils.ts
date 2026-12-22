import { DAY_MS } from '../constants/planner.constants';

import { addPlannerDays } from './planner-date.utils';

interface RecurrenceRule {
  weekdays: number[];
  interval: number;
  startDate: Date;
  endDate: Date | null;
}

export function getIsoWeekday(date: Date): number {
  return date.getUTCDay() || 7;
}

export function getPlannerWeekStart(date: Date): Date {
  return addPlannerDays(date, -(getIsoWeekday(date) - 1));
}

export function matchesRecurrenceDate(
  rule: RecurrenceRule,
  date: Date,
): boolean {
  if (date.getTime() < rule.startDate.getTime()) {
    return false;
  }

  if (rule.endDate && date.getTime() > rule.endDate.getTime()) {
    return false;
  }

  if (!rule.weekdays.includes(getIsoWeekday(date))) {
    return false;
  }

  const anchor = getPlannerWeekStart(rule.startDate);
  const current = getPlannerWeekStart(date);

  const weeks = Math.floor(
    (current.getTime() - anchor.getTime()) / (7 * DAY_MS),
  );

  return weeks >= 0 && weeks % rule.interval === 0;
}

export function generateRecurrenceDates(
  rule: RecurrenceRule,
  from: Date,
  to: Date,
): Date[] {
  const dates: Date[] = [];

  for (
    let date = new Date(Math.max(from.getTime(), rule.startDate.getTime()));
    date.getTime() < to.getTime();
    date = addPlannerDays(date, 1)
  ) {
    if (matchesRecurrenceDate(rule, date)) {
      dates.push(date);
    }
  }

  return dates;
}
