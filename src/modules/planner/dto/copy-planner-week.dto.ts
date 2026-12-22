import { IsBoolean, IsOptional, IsString, Matches } from 'class-validator';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PLANNER_DATE_PATTERN } from '../constants/planner.constants';

export class CopyPlannerWeekDto {
  @ApiProperty({ example: '2026-12-21' })
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  sourceWeekStart!: string;

  @ApiProperty({ example: '2026-12-28' })
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  targetWeekStart!: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  includeSkipped?: boolean;
}
