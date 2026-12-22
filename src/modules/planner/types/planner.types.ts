import type { Prisma } from '../../../generated/prisma/client';

export type PlannerTransaction = Prisma.TransactionClient;

export interface PlannerSchedulingOptions {
  scheduledTime?: string | null;
  timezone?: string | null;
  estimatedDurationMinutes?: number | null;
  reminderMinutes?: number[];
}

export interface PlannerDateRange {
  start: Date;
  end: Date;
  days: number;
}

export interface PlannerMuscleLoadItem {
  muscleId: string;
  plannedPrimarySets: number;
  plannedSecondarySets: number;
  completedPrimarySets: number;
  completedSecondarySets: number;
  exerciseCount: number;
  lastTrainedAt: string | null;
}

export type PlannerInsightSeverity = 'INFO' | 'SUCCESS' | 'WARNING';

export type PlannerInsightType =
  | 'MISSED_WORKOUT'
  | 'CONSECUTIVE_TRAINING'
  | 'MUSCLE_IMBALANCE'
  | 'TRAINING_CONSISTENCY'
  | 'RECOVERY'
  | 'EMPTY_WEEK'
  | 'PROGRAM_PROGRESS';

export interface PlannerInsight {
  id: string;
  type: PlannerInsightType;
  severity: PlannerInsightSeverity;
  title: string;
  description: string;
  taskIds?: string[];
  muscleIds?: string[];
}

export interface PlannerRecoveryItem {
  muscleId: string;
  lastTrainedAt: string | null;
  hoursSinceTraining: number | null;
  estimatedRecoveryPercent: number | null;
  status: 'UNKNOWN' | 'RECOVERING' | 'ESTIMATED_READY';
}
