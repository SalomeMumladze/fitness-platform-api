export interface PlannerStatisticsCounters {
  total: number;

  pending: number;
  inProgress: number;
  completed: number;
  skipped: number;
  missed: number;

  explicitRestDays: number;

  estimatedDurationMinutes: number;
  actualDurationSeconds: number;
  completedSessions: number;
}

export interface PlannerDailyStatistics
  extends PlannerStatisticsCounters {
  date: string;
  completionRate: number;
  heatmapLevel: number;
}

export interface PlannerPeriodStatistics
  extends PlannerStatisticsCounters {
  period: string;
  completionRate: number;
  trainingDays: number;
  completedTrainingDays: number;
}

export interface PlannerRoutineStatistics {
  routineId: string | null;
  name: string;

  total: number;
  completed: number;
  skipped: number;
  missed: number;

  estimatedDurationMinutes: number;
  actualDurationSeconds: number;

  completionRate: number;
}

export interface PlannerHeatmapItem {
  date: string;
  count: number;
  durationSeconds: number;
  level: number;
}

export interface PlannerWeekdayStatistics {
  weekday: number;
  total: number;
  completed: number;
  missed: number;
  durationSeconds: number;
}