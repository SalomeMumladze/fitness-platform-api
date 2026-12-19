import type { SessionRecord } from './session.mapper';

import { calculateSessionSummary } from '../utils/calculate-session-summary';

export function mapSessionHistory(session: SessionRecord) {
  const summary = calculateSessionSummary(session);

  return {
    id: session.id,

    routineId: session.routineId,
    routineName: session.routineName,

    name: session.name,
    notes: session.notes,
    status: session.status,

    startedAt: session.startedAt,
    completedAt: session.completedAt,
    durationSeconds: session.durationSeconds,

    createdAt: session.createdAt,
    updatedAt: session.updatedAt,

    ...summary,

    exercises: session.exercises
      .filter((exercise) => exercise.sets.some((set) => set.isCompleted))
      .map((exercise) => ({
        id: exercise.id,
        exerciseId: exercise.exerciseId,
        name: exercise.exerciseName,
        slug: exercise.exerciseSlug,
        trackingType: exercise.trackingType,

        completedSetCount: exercise.sets.filter((set) => set.isCompleted)
          .length,
      })),
  };
}

export type SessionHistoryResponse = ReturnType<typeof mapSessionHistory>;
