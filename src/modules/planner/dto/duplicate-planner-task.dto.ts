import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  MAX_PLANNER_TASKS_PER_DAY,
  PLANNER_DATE_PATTERN,
} from '../constants/planner.constants';

export class DuplicatePlannerTaskDto {
  @ApiProperty({ example: '2026-12-29' })
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  scheduledDate!: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_PLANNER_TASKS_PER_DAY - 1)
  sortOrder?: number;
}
