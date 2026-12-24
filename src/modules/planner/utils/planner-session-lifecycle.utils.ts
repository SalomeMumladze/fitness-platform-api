import { ConflictException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client';
import { TrainingProgramEnrollmentStatus } from '../../../generated/prisma/enums';
import {
  cancelPlannerReminders,
  synchronizePlannerReminders,
} from '../services/planner-reminder.service';

export async function assertPlannerEnrollmentActive(
  tx: Prisma.TransactionClient,
  userId: string,
  taskId: string,
): Promise<void> {
  const task = await tx.plannerTask.findFirst({
    where: { id: taskId, userId },
    select: { programEnrollment: { select: { status: true } } },
  });
  if (
    task?.programEnrollment &&
    task.programEnrollment.status !== TrainingProgramEnrollmentStatus.ACTIVE
  ) {
    throw new ConflictException('This training program is not active.');
  }
}

export async function cancelPlannerSessionReminders(
  tx: Prisma.TransactionClient,
  userId: string,
  taskId: string,
): Promise<void> {
  await cancelPlannerReminders(tx, userId, taskId);
}

export async function restorePlannerSessionReminders(
  tx: Prisma.TransactionClient,
  userId: string,
  taskId: string,
): Promise<void> {
  const task = await tx.plannerTask.findFirst({
    where: { id: taskId, userId },
    select: { reminderMinutes: true },
  });
  if (!task) return;
  const settings = await tx.plannerSettings.findUnique({
    where: { userId },
    select: { remindersEnabled: true },
  });
  await synchronizePlannerReminders(tx, {
    userId,
    taskId,
    reminderMinutes: task.reminderMinutes,
    enabled: settings?.remindersEnabled ?? true,
  });
}
