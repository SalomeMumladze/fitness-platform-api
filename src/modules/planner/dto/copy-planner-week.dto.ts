import { IsBoolean, IsOptional, IsString, Matches } from 'class-validator';

import { PLANNER_DATE_PATTERN } from '../constants/planner.constants';

export class CopyPlannerWeekDto {
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  sourceWeekStart!: string;

  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  targetWeekStart!: string;

  @IsOptional()
  @IsBoolean()
  includeSkipped?: boolean;
}
