import { IsInt, IsString, Matches, Max, Min } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

import {
  MAX_PLANNER_TASKS_PER_DAY,
  PLANNER_DATE_PATTERN,
} from '../constants/planner.constants';

export class MovePlannerTaskDto {
  @ApiProperty({
    example: '2026-12-23',
  })
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  scheduledDate!: string;

  @ApiProperty({
    example: 0,
  })
  @IsInt()
  @Min(0)
  @Max(MAX_PLANNER_TASKS_PER_DAY - 1)
  sortOrder!: number;
}
