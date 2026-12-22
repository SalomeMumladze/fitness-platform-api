import type { Prisma } from '../../../generated/prisma/client';

import { formatPlannerDate } from '../utils/planner-date.utils';

export const plannerRecurrenceSelect = {
  id: true,
  userId: true,

  type: true,
  title: true,
  description: true,

  routineId: true,

  weekdays: true,
  interval: true,

  startDate: true,
  endDate: true,
  generationStartDate: true,

  scheduledTime: true,
  timezone: true,
  estimatedDurationMinutes: true,
  reminderMinutes: true,

  isActive: true,

  createdAt: true,
  updatedAt: true,

  routine: {
    select: {
      id: true,
      name: true,
      userId: true,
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
        },
      },
    },
  },
} satisfies Prisma.PlannerRecurrenceSelect;

export type PlannerRecurrenceRecord = Prisma.PlannerRecurrenceGetPayload<{
  select: typeof plannerRecurrenceSelect;
}>;

export function mapPlannerRecurrence(recurrence: PlannerRecurrenceRecord) {
  const routine = recurrence.routine;

  const isRoutineAvailable =
    routine !== null &&
    routine.userId === recurrence.userId &&
    routine.deletedAt === null &&
    routine.exercises.every(
      ({ exercise }) =>
        exercise.isActive &&
        exercise.deletedAt === null &&
        (exercise.ownerId === null || exercise.ownerId === recurrence.userId),
    );

  return {
    id: recurrence.id,
    type: recurrence.type,

    title: recurrence.title,
    description: recurrence.description,

    routineId: recurrence.routineId,

    routine: routine
      ? {
          id: routine.id,
          name: routine.name,
          isAvailable: isRoutineAvailable,
        }
      : null,

    weekdays: [...recurrence.weekdays].sort((a, b) => a - b),

    interval: recurrence.interval,

    startDate: formatPlannerDate(recurrence.startDate),

    endDate: recurrence.endDate ? formatPlannerDate(recurrence.endDate) : null,

    generationStartDate: recurrence.generationStartDate
      ? formatPlannerDate(recurrence.generationStartDate)
      : null,

    scheduledTime: recurrence.scheduledTime,
    timezone: recurrence.timezone,

    estimatedDurationMinutes: recurrence.estimatedDurationMinutes,

    reminderMinutes: recurrence.reminderMinutes,

    isActive: recurrence.isActive,

    createdAt: recurrence.createdAt,
    updatedAt: recurrence.updatedAt,
  };
}
