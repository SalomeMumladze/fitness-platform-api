import type { ExerciseTrackingType } from '../../../../generated/prisma/enums';

export interface ExerciseStatisticsSet {
  id: string;
  weight: number | null;
  reps: number | null;
  durationSeconds: number | null;
  distanceMeters: number | null;
}

export interface ExerciseStatisticsRecord {
  id: string;
  trackingType: ExerciseTrackingType;

  session: {
    id: string;
    completedAt: Date | null;
  };

  sets: ExerciseStatisticsSet[];
}

export interface ExercisePersonalRecord {
  value: number;
  setId: string;
  sessionId: string;
  achievedAt: Date;
}

export interface ExercisePersonalRecords {
  maxWeight: ExercisePersonalRecord | null;
  maxReps: ExercisePersonalRecord | null;
  maxDurationSeconds: ExercisePersonalRecord | null;
  maxDistanceMeters: ExercisePersonalRecord | null;
  maxEstimatedOneRepMax: ExercisePersonalRecord | null;
  maxSetVolume: ExercisePersonalRecord | null;
  minAssistanceWeight: ExercisePersonalRecord | null;
  maxSpeedMetersPerSecond: ExercisePersonalRecord | null;
}

export interface ExerciseStatistics {
  trackingType: ExerciseTrackingType;

  totalWorkouts: number;
  totalSets: number;

  totalReps: number | null;
  totalVolume: number | null;
  totalDurationSeconds: number | null;
  totalDistanceMeters: number | null;

  firstPerformedAt: Date | null;
  lastPerformedAt: Date | null;

  personalRecords: ExercisePersonalRecords;
}

export interface ExerciseProgressPoint {
  sessionId: string;
  date: Date;

  completedSetCount: number;

  maxWeight: number | null;
  maxReps: number | null;
  totalReps: number | null;
  totalVolume: number | null;

  maxDurationSeconds: number | null;
  totalDurationSeconds: number | null;

  maxDistanceMeters: number | null;
  totalDistanceMeters: number | null;

  estimatedOneRepMax: number | null;
  minAssistanceWeight: number | null;
  maxSpeedMetersPerSecond: number | null;
}
