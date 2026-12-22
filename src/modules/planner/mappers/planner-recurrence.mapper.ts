import type { Prisma } from '../../../generated/prisma/client';

import { formatPlannerDate } from '../utils/planner-date.utils';

export const plannerRecurrenceSelect = {
  id: true,
  type: true,
  title: true,
  description: true,
  routineId: true,

  weekdays: true,
  interval: true,

  startDate: true,
  endDate: true,

  isActive: true,

  createdAt: true,
  updatedAt: true,

  routine: {
    select: {
      id: true,
      name: true,
      deletedAt: true,
    },
  },
} satisfies Prisma.PlannerRecurrenceSelect;

export type PlannerRecurrenceRecord = Prisma.PlannerRecurrenceGetPayload<{
  select: typeof plannerRecurrenceSelect;
}>;

export function mapPlannerRecurrence(recurrence: PlannerRecurrenceRecord) {
  return {
    id: recurrence.id,
    type: recurrence.type,

    title: recurrence.title,
    description: recurrence.description,

    routineId: recurrence.routineId,

    routine: recurrence.routine
      ? {
          id: recurrence.routine.id,
          name: recurrence.routine.name,
          isAvailable: recurrence.routine.deletedAt === null,
        }
      : null,

    weekdays: [...recurrence.weekdays].sort((a, b) => a - b),

    interval: recurrence.interval,

    startDate: formatPlannerDate(recurrence.startDate),

    endDate: recurrence.endDate ? formatPlannerDate(recurrence.endDate) : null,

    isActive: recurrence.isActive,

    createdAt: recurrence.createdAt,
    updatedAt: recurrence.updatedAt,
  };
}
