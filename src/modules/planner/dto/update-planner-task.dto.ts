import { IsIn, IsString, MaxLength, ValidateIf } from 'class-validator';

import { ApiPropertyOptional } from '@nestjs/swagger';

import { PlannerTaskStatus } from '../../../generated/prisma/enums';

import { MAX_PLANNER_DESCRIPTION_LENGTH } from '../constants/planner.constants';

export const MANUAL_PLANNER_STATUSES = [
  PlannerTaskStatus.PENDING,
  PlannerTaskStatus.SKIPPED,
] as const;

export type ManualPlannerStatus = (typeof MANUAL_PLANNER_STATUSES)[number];

import { PlannerSchedulingDto } from './planner-scheduling.dto';

export class UpdatePlannerTaskDto extends PlannerSchedulingDto {
  @ApiPropertyOptional({
    nullable: true,
  })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(MAX_PLANNER_DESCRIPTION_LENGTH)
  description?: string | null;

  @ApiPropertyOptional({
    enum: [...MANUAL_PLANNER_STATUSES],
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsIn(MANUAL_PLANNER_STATUSES)
  status?: ManualPlannerStatus;
}
