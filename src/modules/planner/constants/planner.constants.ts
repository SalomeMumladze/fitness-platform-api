// Date and time

export const DAY_MS = 24 * 60 * 60 * 1000;

export const PLANNER_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const PLANNER_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// Calendar limits

export const MAX_PLANNER_RANGE_DAYS = 42;

export const MAX_PLANNER_CALENDAR_RANGE_DAYS = MAX_PLANNER_RANGE_DAYS;

export const MAX_PLANNER_ANALYTICS_RANGE_DAYS = 366;

// Planner task limits

export const MAX_PLANNER_TASKS_PER_DAY = 50;
export const MAX_PLANNER_DESCRIPTION_LENGTH = 2000;
export const MAX_PLANNER_BULK_TASKS = 100;

// Recurrence

export const MAX_RECURRENCE_INTERVAL = 12;
export const MAX_ACTIVE_RECURRENCES = 50;
export const RECURRENCE_GENERATION_DAYS = 90;

// Notes

export const MAX_PLANNER_NOTE_LENGTH = 5000;

// Scheduling

export const MIN_WORKOUT_DURATION_MINUTES = 1;
export const MAX_WORKOUT_DURATION_MINUTES = 720;

export const DEFAULT_WORKOUT_DURATION_MINUTES = 60;
export const DEFAULT_PLANNER_TIMEZONE = 'UTC';

// Reminders

export const MAX_PLANNER_REMINDERS = 5;
export const MAX_REMINDER_MINUTES = 10080;
export const MAX_REMINDER_ATTEMPTS = 3;

// Training programs

export const MAX_TRAINING_PROGRAM_WEEKS = 52;
export const MAX_PROGRAM_WORKOUTS = 500;
export const MAX_PROGRAM_PHASES = 52;

// Recovery and readiness

export const MIN_READINESS_SCORE = 1;
export const MAX_READINESS_SCORE = 5;
