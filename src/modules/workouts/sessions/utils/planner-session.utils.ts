import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import type { Prisma } from '../../../../generated/prisma/client';

import {
  PlannerTaskStatus,
  PlannerTaskType,
  WorkoutSessionStatus,
} from '../../../../generated/prisma/enums';

import {
  assertPlannerEnrollmentActive,
  cancelPlannerSessionReminders,
  restorePlannerSessionReminders,
} from '../../../planner/utils/planner-session-lifecycle.utils';

export async function resolvePlannerTask(
  tx: Prisma.TransactionClient,
  userId: string,
  plannerTaskId: string,
  routineId?: string,
) {
  const task = await tx.plannerTask.findFirst({
    where: {
      id: plannerTaskId,
      userId,
    },
  });

  if (!task) {
    throw new NotFoundException('Planner task not found.');
  }

  if (task.type !== PlannerTaskType.WORKOUT) {
    throw new BadRequestException('This task is not a workout.');
  }

  if (task.status !== PlannerTaskStatus.PENDING) {
    throw new ConflictException('Only pending workouts can be started.');
  }

  if (!task.routineId) {
    throw new BadRequestException('The scheduled routine is unavailable.');
  }

  if (routineId && routineId !== task.routineId) {
    throw new BadRequestException('Routine does not match the planner task.');
  }

  await assertPlannerEnrollmentActive(tx, userId, task.id);

  return task;
}

export async function markPlannerTaskStarted(
  tx: Prisma.TransactionClient,
  userId: string,
  plannerTaskId: string,
) {
  const result = await tx.plannerTask.updateMany({
    where: {
      id: plannerTaskId,
      userId,
      status: PlannerTaskStatus.PENDING,
    },
    data: {
      status: PlannerTaskStatus.IN_PROGRESS,
      completedAt: null,
    },
  });

  if (result.count !== 1) {
    throw new ConflictException('Planner task has changed. Please refresh.');
  }

  await cancelPlannerSessionReminders(tx, userId, plannerTaskId);
}

export async function markPlannerTaskCompleted(
  tx: Prisma.TransactionClient,
  userId: string,
  plannerTaskId: string | null,
  completedAt: Date,
) {
  if (!plannerTaskId) return;

  const result = await tx.plannerTask.updateMany({
    where: {
      id: plannerTaskId,
      userId,
      status: PlannerTaskStatus.IN_PROGRESS,
    },
    data: {
      status: PlannerTaskStatus.COMPLETED,
      completedAt,
    },
  });

  if (result.count !== 1) {
    throw new ConflictException('Planner task status has changed.');
  }

  await cancelPlannerSessionReminders(tx, userId, plannerTaskId);
}

export async function restorePlannerTask(
  tx: Prisma.TransactionClient,
  userId: string,
  plannerTaskId: string | null,
) {
  if (!plannerTaskId) return;

  const activeSession = await tx.workoutSession.findFirst({
    where: {
      userId,
      plannerTaskId,
      deletedAt: null,
      status: WorkoutSessionStatus.IN_PROGRESS,
    },
    select: {
      id: true,
    },
  });

  const completedSession = await tx.workoutSession.findFirst({
    where: {
      userId,
      plannerTaskId,
      deletedAt: null,
      status: WorkoutSessionStatus.COMPLETED,
    },
    orderBy: {
      completedAt: 'desc',
    },
    select: {
      completedAt: true,
    },
  });

  await tx.plannerTask.updateMany({
    where: {
      id: plannerTaskId,
      userId,
      status: {
        in: [PlannerTaskStatus.IN_PROGRESS, PlannerTaskStatus.COMPLETED],
      },
    },
    data: {
      status: activeSession
        ? PlannerTaskStatus.IN_PROGRESS
        : completedSession
          ? PlannerTaskStatus.COMPLETED
          : PlannerTaskStatus.PENDING,

      completedAt: activeSession
        ? null
        : (completedSession?.completedAt ?? null),
    },
  });
  await restorePlannerSessionReminders(tx, userId, plannerTaskId);
}
