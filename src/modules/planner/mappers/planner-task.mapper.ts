import type { Prisma } from '../../../generated/prisma/client';

import { WorkoutSessionStatus } from '../../../generated/prisma/enums';

import { formatPlannerDate } from '../utils/planner-date.utils';

export const plannerTaskSelect = {
  id: true,
  userId: true,

  type: true,
  status: true,

  title: true,
  description: true,

  scheduledDate: true,
  scheduledTime: true,
  timezone: true,
  estimatedDurationMinutes: true,
  reminderMinutes: true,

  sortOrder: true,

  routineId: true,
  recurrenceId: true,
  occurrenceDate: true,

  programEnrollmentId: true,
  programWorkoutId: true,

  completedAt: true,
  createdAt: true,
  updatedAt: true,

  routine: {
    select: {
      id: true,
      name: true,
      deletedAt: true,

      exercises: {
        select: {
          exercise: {
            select: {
              isActive: true,
              deletedAt: true,
              ownerId: true,
            },
          },

          _count: {
            select: {
              sets: true,
            },
          },
        },
      },
    },
  },

  recurrence: {
    select: {
      id: true,
      weekdays: true,
      interval: true,
      isActive: true,
    },
  },

  sessions: {
    where: {
      deletedAt: null,

      status: {
        in: [WorkoutSessionStatus.IN_PROGRESS, WorkoutSessionStatus.COMPLETED],
      },
    },

    orderBy: [
      {
        startedAt: 'desc',
      },
      {
        id: 'desc',
      },
    ],

    select: {
      id: true,
      userId: true,
      name: true,
      status: true,
      startedAt: true,
      completedAt: true,
      durationSeconds: true,
    },
  },
} satisfies Prisma.PlannerTaskSelect;

export type PlannerTaskRecord = Prisma.PlannerTaskGetPayload<{
  select: typeof plannerTaskSelect;
}>;

export function mapPlannerTask(task: PlannerTaskRecord) {
  const routine = task.routine;
  const recurrence = task.recurrence;

  const ownedSessions = task.sessions.filter(
    (session) => session.userId === task.userId,
  );

  const activeSession = ownedSessions.find(
    (session) => session.status === WorkoutSessionStatus.IN_PROGRESS,
  );

  const completedSession = ownedSessions.find(
    (session) => session.status === WorkoutSessionStatus.COMPLETED,
  );

  const session = activeSession ?? completedSession ?? null;

  const isRoutineAvailable =
    routine !== null &&
    routine.deletedAt === null &&
    routine.exercises.every(
      ({ exercise }) =>
        exercise.isActive &&
        exercise.deletedAt === null &&
        (exercise.ownerId === null || exercise.ownerId === task.userId),
    );

  return {
    id: task.id,

    type: task.type,
    status: task.status,

    title: task.title,
    description: task.description,

    scheduledDate: formatPlannerDate(task.scheduledDate),
    scheduledTime: task.scheduledTime,
    timezone: task.timezone,
    estimatedDurationMinutes: task.estimatedDurationMinutes,
    reminderMinutes: task.reminderMinutes,

    sortOrder: task.sortOrder,

    routineId: task.routineId,

    routine: routine
      ? {
          id: routine.id,
          name: routine.name,

          isAvailable: isRoutineAvailable,

          exerciseCount: routine.exercises.length,

          setCount: routine.exercises.reduce(
            (total, exercise) => total + exercise._count.sets,
            0,
          ),
        }
      : null,

    recurrenceId: task.recurrenceId,

    occurrenceDate: task.occurrenceDate
      ? formatPlannerDate(task.occurrenceDate)
      : null,

    isRecurring: task.recurrenceId !== null,

    recurrence: recurrence
      ? {
          id: recurrence.id,

          weekdays: [...recurrence.weekdays].sort((a, b) => a - b),

          interval: recurrence.interval,
          isActive: recurrence.isActive,
        }
      : null,

    programEnrollmentId: task.programEnrollmentId,
    programWorkoutId: task.programWorkoutId,

    session: session
      ? {
          id: session.id,
          name: session.name,
          status: session.status,

          startedAt: session.startedAt,
          completedAt: session.completedAt,

          durationSeconds: session.durationSeconds,
        }
      : null,

    completedAt: task.completedAt,

    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}
