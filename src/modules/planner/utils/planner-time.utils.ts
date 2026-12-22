import { BadRequestException } from '@nestjs/common';
import { DateTime, IANAZone } from 'luxon';

import {
  DEFAULT_PLANNER_TIMEZONE,
  PLANNER_TIME_PATTERN,
} from '../constants/planner.constants';

export function validatePlannerTimezone(timezone: string): string {
  if (!IANAZone.isValidZone(timezone)) {
    throw new BadRequestException('Invalid timezone.');
  }

  return timezone;
}

export function validatePlannerTime(time: string): string {
  if (!PLANNER_TIME_PATTERN.test(time)) {
    throw new BadRequestException('Invalid time. Expected HH:mm format.');
  }

  return time;
}

export function getPlannerToday(timezone = DEFAULT_PLANNER_TIMEZONE): string {
  validatePlannerTimezone(timezone);

  return DateTime.now().setZone(timezone).toISODate()!;
}

export function resolvePlannerScheduledAt(
  date: Date,
  time: string,
  timezone = DEFAULT_PLANNER_TIMEZONE,
): Date {
  validatePlannerTimezone(timezone);
  validatePlannerTime(time);

  const dateString = date.toISOString().slice(0, 10);

  const value = DateTime.fromISO(`${dateString}T${time}:00`, {
    zone: timezone,
  });

  if (
    !value.isValid ||
    value.toFormat('yyyy-MM-dd HH:mm') !== `${dateString} ${time}`
  ) {
    throw new BadRequestException('Invalid scheduled date or time.');
  }

  return value.toUTC().toJSDate();
}

export function resolvePlannerReminderAt(
  date: Date,
  time: string,
  timezone: string,
  minutesBefore: number,
): Date {
  const scheduledAt = resolvePlannerScheduledAt(date, time, timezone);

  return DateTime.fromJSDate(scheduledAt)
    .minus({ minutes: minutesBefore })
    .toJSDate();
}

export function isPlannerTaskMissed(
  date: Date,
  time: string | null,
  timezone = DEFAULT_PLANNER_TIMEZONE,
  now = new Date(),
): boolean {
  if (time) {
    return (
      resolvePlannerScheduledAt(date, time, timezone).getTime() < now.getTime()
    );
  }

  const today = DateTime.fromJSDate(now).setZone(timezone).toISODate()!;

  return date.toISOString().slice(0, 10) < today;
}
