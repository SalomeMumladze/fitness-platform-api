import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PlannerTaskType } from '../../../generated/prisma/enums';

import {
  MAX_PLANNER_DESCRIPTION_LENGTH,
  MAX_PLANNER_TASKS_PER_DAY,
  PLANNER_DATE_PATTERN,
} from '../constants/planner.constants';

import { PlannerSchedulingDto } from './planner-scheduling.dto';

export class CreatePlannerTaskDto extends PlannerSchedulingDto {
  @ApiProperty({
    enum: PlannerTaskType,
  })
  @IsEnum(PlannerTaskType)
  type!: PlannerTaskType;

  @ApiProperty({
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  routineId?: string;

  @ApiProperty({
    example: '2026-12-22',
  })
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  scheduledDate!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(MAX_PLANNER_DESCRIPTION_LENGTH)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_PLANNER_TASKS_PER_DAY - 1)
  sortOrder?: number;
}
