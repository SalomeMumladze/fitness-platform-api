import type { ExerciseTrackingType } from '../../../../generated/prisma/enums';

import type {
  ExerciseProgressPoint,
  ExerciseStatisticsRecord,
} from '../types/exercise-statistics.types';

import { calculateExerciseStatistics } from './calculate-exercise-statistics';

export function calculateExerciseProgress(
  trackingType: ExerciseTrackingType,
  records: ExerciseStatisticsRecord[],
): ExerciseProgressPoint[] {
  const workouts = new Map<string, ExerciseStatisticsRecord[]>();

  for (const record of records) {
    if (!record.session.completedAt) {
      continue;
    }

    const group = workouts.get(record.session.id) ?? [];

    group.push(record);

    workouts.set(record.session.id, group);
  }

  const points: ExerciseProgressPoint[] = [];

  for (const [sessionId, group] of workouts) {
    const statistics = calculateExerciseStatistics(trackingType, group);

    const date = group[0]?.session.completedAt;

    if (!date) {
      continue;
    }

    const { personalRecords } = statistics;

    points.push({
      sessionId,
      date,

      completedSetCount: statistics.totalSets,

      maxWeight: personalRecords.maxWeight?.value ?? null,

      maxReps: personalRecords.maxReps?.value ?? null,

      totalReps: statistics.totalReps,
      totalVolume: statistics.totalVolume,

      maxDurationSeconds: personalRecords.maxDurationSeconds?.value ?? null,

      totalDurationSeconds: statistics.totalDurationSeconds,

      maxDistanceMeters: personalRecords.maxDistanceMeters?.value ?? null,

      totalDistanceMeters: statistics.totalDistanceMeters,

      estimatedOneRepMax: personalRecords.maxEstimatedOneRepMax?.value ?? null,

      minAssistanceWeight: personalRecords.minAssistanceWeight?.value ?? null,

      maxSpeedMetersPerSecond:
        personalRecords.maxSpeedMetersPerSecond?.value ?? null,
    });
  }

  return points.sort(
    (a, b) =>
      a.date.getTime() - b.date.getTime() ||
      a.sessionId.localeCompare(b.sessionId),
  );
}
