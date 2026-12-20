import { ExerciseTrackingType } from '../../../../../generated/prisma/enums';

import type { RoutineAnalyticsRecord } from '../routine-analytics.select';

import type { RoutineWorkoutMetrics } from '../types/routine-analytics.types';

export const roundMetric = (value: number): number =>
  Math.round(value * 1000) / 1000;

export const calculateRoutineMetrics = (
  exercises: RoutineAnalyticsRecord['exercises'],
): RoutineWorkoutMetrics => {
  const metrics: RoutineWorkoutMetrics = {
    completedExerciseCount: 0,
    completedSetCount: 0,

    totalReps: 0,
    totalVolume: 0,

    totalDistanceMeters: 0,
    totalExerciseDurationSeconds: 0,
  };

  for (const exercise of exercises) {
    if (!exercise.sets.length) {
      continue;
    }

    metrics.completedExerciseCount += 1;

    const supportsVolume =
      exercise.trackingType === ExerciseTrackingType.WEIGHT_REPS ||
      exercise.trackingType === ExerciseTrackingType.WEIGHTED_BODYWEIGHT;

    for (const set of exercise.sets) {
      const weight = Number(set.weight ?? 0);
      const reps = set.reps ?? 0;

      metrics.completedSetCount += 1;
      metrics.totalReps += reps;

      metrics.totalDistanceMeters += Number(set.distanceMeters ?? 0);

      metrics.totalExerciseDurationSeconds += set.durationSeconds ?? 0;

      if (supportsVolume) {
        metrics.totalVolume += weight * reps;
      }
    }
  }

  metrics.totalVolume = roundMetric(metrics.totalVolume);

  metrics.totalDistanceMeters = roundMetric(metrics.totalDistanceMeters);

  return metrics;
};
