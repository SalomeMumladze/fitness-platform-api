import type { SessionRecord } from '../mappers/session.mapper';

export function calculateSessionSummary(session: SessionRecord) {
  let exerciseCount = 0;
  let setCount = 0;
  let completedSetCount = 0;
  let totalReps = 0;
  let totalVolume = 0;
  let totalDistanceMeters = 0;
  let totalExerciseDurationSeconds = 0;

  for (const exercise of session.exercises) {
    const completedSets = exercise.sets.filter((set) => set.isCompleted);

    setCount += exercise.sets.length;

    if (completedSets.length > 0) {
      exerciseCount++;
    }

    for (const set of completedSets) {
      completedSetCount++;

      const weight = set.weight?.toNumber() ?? 0;
      const reps = set.reps ?? 0;

      totalReps += reps;

      totalDistanceMeters += set.distanceMeters?.toNumber() ?? 0;

      totalExerciseDurationSeconds += set.durationSeconds ?? 0;

      if (
        exercise.trackingType === 'WEIGHT_REPS' ||
        exercise.trackingType === 'WEIGHTED_BODYWEIGHT'
      ) {
        totalVolume += weight * reps;
      }
    }
  }

  return {
    exerciseCount,
    setCount,
    completedSetCount,
    totalReps,

    totalVolume: Number(totalVolume.toFixed(3)),

    totalDistanceMeters: Number(totalDistanceMeters.toFixed(3)),

    totalExerciseDurationSeconds,
  };
}
