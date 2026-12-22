export interface ReadinessInput {
  energy: number;
  sleepQuality: number;
  soreness: number;
  stress: number;
}

export function calculateReadinessScore(input: ReadinessInput): number {
  const energy = (input.energy - 1) / 4;

  const sleep = (input.sleepQuality - 1) / 4;

  const soreness = (5 - input.soreness) / 4;

  const stress = (5 - input.stress) / 4;

  return Math.round(
    (energy * 0.25 + sleep * 0.25 + soreness * 0.25 + stress * 0.25) * 100,
  );
}

export function getReadinessLevel(score: number): 'LOW' | 'MODERATE' | 'HIGH' {
  if (score < 40) return 'LOW';

  if (score < 75) return 'MODERATE';

  return 'HIGH';
}

export function estimateMuscleRecovery(lastTrainedAt: Date | null, now: Date) {
  if (!lastTrainedAt) {
    return {
      hoursSinceTraining: null,
      estimatedRecoveryPercent: null,
      status: 'UNKNOWN' as const,
    };
  }

  const hoursSinceTraining = Math.max(
    0,
    (now.getTime() - lastTrainedAt.getTime()) / 3600000,
  );

  const estimatedRecoveryPercent = Math.min(
    100,
    Math.round((hoursSinceTraining / 48) * 100),
  );

  return {
    hoursSinceTraining: Math.round(hoursSinceTraining * 10) / 10,

    estimatedRecoveryPercent,

    status:
      hoursSinceTraining >= 48
        ? ('ESTIMATED_READY' as const)
        : ('RECOVERING' as const),
  };
}
