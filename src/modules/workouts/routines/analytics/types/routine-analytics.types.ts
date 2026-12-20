export interface RoutineWorkoutMetrics {
  completedExerciseCount: number;
  completedSetCount: number;

  totalReps: number;
  totalVolume: number;

  totalDistanceMeters: number;
  totalExerciseDurationSeconds: number;
}

export interface RoutineStatistics extends RoutineWorkoutMetrics {
  routineId: string;

  totalWorkouts: number;
  workoutsWithCompletedSets: number;

  totalDurationSeconds: number;
  averageDurationSeconds: number | null;
  maxDurationSeconds: number | null;

  averageVolume: number | null;
  bestVolume: number | null;

  firstPerformedAt: string | null;
  lastPerformedAt: string | null;
}

export interface RoutineProgressPoint extends RoutineWorkoutMetrics {
  sessionId: string;
  name: string;
  completedAt: string;
  durationSeconds: number | null;
}

export interface RoutineProgress {
  routineId: string;
  from: string;
  to: string;
  points: RoutineProgressPoint[];
}
