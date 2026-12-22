import { ConflictException } from '@nestjs/common';

import { PlannerTaskStatus } from '../../../generated/prisma/enums';

export function assertPlannerTaskMovable(status: PlannerTaskStatus): void {
  if (status !== PlannerTaskStatus.PENDING) {
    throw new ConflictException('Only pending tasks can be moved.');
  }
}

export function assertPlannerTaskRemovable(status: PlannerTaskStatus): void {
  if (
    status === PlannerTaskStatus.IN_PROGRESS ||
    status === PlannerTaskStatus.COMPLETED
  ) {
    throw new ConflictException('Active or completed tasks cannot be removed.');
  }
}

export function assertPlannerStatusTransition(
  current: PlannerTaskStatus,
  next: PlannerTaskStatus,
): void {
  if (current === next) {
    return;
  }

  const canSkip =
    current === PlannerTaskStatus.PENDING && next === PlannerTaskStatus.SKIPPED;

  const canRestore =
    current === PlannerTaskStatus.SKIPPED && next === PlannerTaskStatus.PENDING;

  if (!canSkip && !canRestore) {
    throw new ConflictException(
      'This planner status transition is not allowed.',
    );
  }
}
