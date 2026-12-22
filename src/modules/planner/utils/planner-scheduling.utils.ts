import { BadRequestException } from '@nestjs/common';

import {
  MAX_PLANNER_REMINDERS,
  MAX_REMINDER_MINUTES,
} from '../constants/planner.constants';

import {
  resolvePlannerScheduledAt,
  validatePlannerTimezone,
} from './planner-time.utils';

export interface PlannerSchedule {
  scheduledTime: string | null;
  timezone: string | null;
  estimatedDurationMinutes: number | null;
  reminderMinutes: number[];
}

export interface PlannerScheduleInput {
  scheduledTime?: string | null;
  timezone?: string | null;
  estimatedDurationMinutes?: number | null;
  reminderMinutes?: number[];
}

export function normalizePlannerReminders(values: number[]): number[] {
  const normalized = [...new Set(values)].sort((a, b) => a - b);

  if (
    normalized.length > MAX_PLANNER_REMINDERS ||
    normalized.some(
      (value) =>
        !Number.isInteger(value) || value < 0 || value > MAX_REMINDER_MINUTES,
    )
  ) {
    throw new BadRequestException('Invalid reminder configuration.');
  }

  return normalized;
}

export function mergePlannerSchedule(
  input: PlannerScheduleInput,
  previous: PlannerSchedule,
): PlannerSchedule {
  const timezone = validatePlannerTimezone(
    input.timezone ?? previous.timezone ?? 'UTC',
  );

  const scheduledTime =
    input.scheduledTime !== undefined
      ? input.scheduledTime
      : previous.scheduledTime;

  const estimatedDurationMinutes =
    input.estimatedDurationMinutes !== undefined
      ? input.estimatedDurationMinutes
      : previous.estimatedDurationMinutes;

  const reminderMinutes = normalizePlannerReminders(
    input.reminderMinutes ?? previous.reminderMinutes,
  );

  return {
    scheduledTime,
    timezone,
    estimatedDurationMinutes,
    reminderMinutes,
  };
}

export function validatePlannerScheduleDate(
  date: Date,
  schedule: PlannerSchedule,
): void {
  if (!schedule.scheduledTime) {
    return;
  }

  resolvePlannerScheduledAt(
    date,
    schedule.scheduledTime,
    schedule.timezone ?? 'UTC',
  );
}
