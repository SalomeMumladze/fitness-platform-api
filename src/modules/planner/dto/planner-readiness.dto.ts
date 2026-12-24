import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import {
  PLANNER_DATE_PATTERN,
  MIN_READINESS_SCORE,
  MAX_READINESS_SCORE,
  MAX_PLANNER_NOTE_LENGTH,
} from '../constants/planner.constants';

export class PlannerReadinessDateDto {
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  date!: string;
}

export class UpsertPlannerReadinessDto
  extends PlannerReadinessDateDto {
  @IsInt()
  @Min(MIN_READINESS_SCORE)
  @Max(MAX_READINESS_SCORE)
  energy!: number;

  @IsInt()
  @Min(MIN_READINESS_SCORE)
  @Max(MAX_READINESS_SCORE)
  sleepQuality!: number;

  @IsInt()
  @Min(MIN_READINESS_SCORE)
  @Max(MAX_READINESS_SCORE)
  soreness!: number;

  @IsInt()
  @Min(MIN_READINESS_SCORE)
  @Max(MAX_READINESS_SCORE)
  stress!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(24)
  sleepHours?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_PLANNER_NOTE_LENGTH)
  notes?: string | null;
}