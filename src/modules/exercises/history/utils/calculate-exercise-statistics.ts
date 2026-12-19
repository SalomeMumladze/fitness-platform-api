import type { ExerciseTrackingType } from '../../../../generated/prisma/enums';

import type {
  ExercisePersonalRecord,
  ExercisePersonalRecords,
  ExerciseStatistics,
  ExerciseStatisticsRecord,
} from '../types/exercise-statistics.types';

const round = (value: number): number => Number(value.toFixed(3));

export function calculateEstimatedOneRepMax(
  weight: number,
  reps: number,
): number | null {
  if (weight <= 0 || reps < 1 || reps > 10) {
    return null;
  }

  if (reps === 1) {
    return weight;
  }

  return round(weight * (1 + reps / 30));
}

function createPersonalRecords(): ExercisePersonalRecords {
  return {
    maxWeight: null,
    maxReps: null,
    maxDurationSeconds: null,
    maxDistanceMeters: null,
    maxEstimatedOneRepMax: null,
    maxSetVolume: null,
    minAssistanceWeight: null,
    maxSpeedMetersPerSecond: null,
  };
}

function updateRecord(
  current: ExercisePersonalRecord | null,
  candidate: ExercisePersonalRecord,
  direction: 'max' | 'min' = 'max',
): ExercisePersonalRecord {
  if (!current) {
    return candidate;
  }

  const isBetter =
    direction === 'max'
      ? candidate.value > current.value
      : candidate.value < current.value;

  if (isBetter) {
    return candidate;
  }

  if (
    candidate.value === current.value &&
    candidate.achievedAt < current.achievedAt
  ) {
    return candidate;
  }

  return current;
}

export function groupByTrackingType(
  records: ExerciseStatisticsRecord[],
): Map<ExerciseTrackingType, ExerciseStatisticsRecord[]> {
  const groups = new Map<ExerciseTrackingType, ExerciseStatisticsRecord[]>();

  for (const record of records) {
    const group = groups.get(record.trackingType) ?? [];

    group.push(record);

    groups.set(record.trackingType, group);
  }

  return groups;
}

export function calculateExerciseStatistics(
  trackingType: ExerciseTrackingType,
  records: ExerciseStatisticsRecord[],
): ExerciseStatistics {
  const personalRecords = createPersonalRecords();

  const workoutIds = new Set<string>();

  const supportsVolume =
    trackingType === 'WEIGHT_REPS' || trackingType === 'WEIGHTED_BODYWEIGHT';

  const supportsAssistance = trackingType === 'ASSISTED_WEIGHT_REPS';

  let totalSets = 0;

  let totalReps: number | null = null;
  let totalVolume: number | null = null;
  let totalDurationSeconds: number | null = null;
  let totalDistanceMeters: number | null = null;

  let firstPerformedAt: Date | null = null;
  let lastPerformedAt: Date | null = null;

  for (const record of records) {
    const date = record.session.completedAt;

    if (!date || !record.sets.length) {
      continue;
    }

    workoutIds.add(record.session.id);

    if (!firstPerformedAt || date < firstPerformedAt) {
      firstPerformedAt = date;
    }

    if (!lastPerformedAt || date > lastPerformedAt) {
      lastPerformedAt = date;
    }

    for (const set of record.sets) {
      totalSets++;

      const candidate = (value: number): ExercisePersonalRecord => ({
        value: round(value),
        setId: set.id,
        sessionId: record.session.id,
        achievedAt: date,
      });

      if (set.weight !== null) {
        if (supportsAssistance) {
          personalRecords.minAssistanceWeight = updateRecord(
            personalRecords.minAssistanceWeight,
            candidate(set.weight),
            'min',
          );
        } else {
          personalRecords.maxWeight = updateRecord(
            personalRecords.maxWeight,
            candidate(set.weight),
          );
        }
      }

      if (set.reps !== null) {
        totalReps = (totalReps ?? 0) + set.reps;

        personalRecords.maxReps = updateRecord(
          personalRecords.maxReps,
          candidate(set.reps),
        );
      }

      if (set.durationSeconds !== null) {
        totalDurationSeconds =
          (totalDurationSeconds ?? 0) + set.durationSeconds;

        personalRecords.maxDurationSeconds = updateRecord(
          personalRecords.maxDurationSeconds,
          candidate(set.durationSeconds),
        );
      }

      if (set.distanceMeters !== null) {
        totalDistanceMeters = (totalDistanceMeters ?? 0) + set.distanceMeters;

        personalRecords.maxDistanceMeters = updateRecord(
          personalRecords.maxDistanceMeters,
          candidate(set.distanceMeters),
        );
      }

      if (supportsVolume && set.weight !== null && set.reps !== null) {
        const volume = set.weight * set.reps;

        totalVolume = (totalVolume ?? 0) + volume;

        personalRecords.maxSetVolume = updateRecord(
          personalRecords.maxSetVolume,
          candidate(volume),
        );
      }

      if (
        trackingType === 'WEIGHT_REPS' &&
        set.weight !== null &&
        set.reps !== null
      ) {
        const estimatedOneRepMax = calculateEstimatedOneRepMax(
          set.weight,
          set.reps,
        );

        if (estimatedOneRepMax !== null) {
          personalRecords.maxEstimatedOneRepMax = updateRecord(
            personalRecords.maxEstimatedOneRepMax,
            candidate(estimatedOneRepMax),
          );
        }
      }

      if (
        trackingType === 'DISTANCE_DURATION' &&
        set.distanceMeters !== null &&
        set.durationSeconds !== null &&
        set.durationSeconds > 0
      ) {
        const speed = set.distanceMeters / set.durationSeconds;

        personalRecords.maxSpeedMetersPerSecond = updateRecord(
          personalRecords.maxSpeedMetersPerSecond,
          candidate(speed),
        );
      }
    }
  }

  return {
    trackingType,

    totalWorkouts: workoutIds.size,
    totalSets,

    totalReps,

    totalVolume: totalVolume === null ? null : round(totalVolume),

    totalDurationSeconds,

    totalDistanceMeters:
      totalDistanceMeters === null ? null : round(totalDistanceMeters),

    firstPerformedAt,
    lastPerformedAt,

    personalRecords,
  };
}
