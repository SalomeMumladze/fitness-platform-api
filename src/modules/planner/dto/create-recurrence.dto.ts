import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import {
  MAX_PLANNER_DESCRIPTION_LENGTH,
  MAX_RECURRENCE_INTERVAL,
  PLANNER_DATE_PATTERN,
} from '../constants/planner.constants';

import { PlannerSchedulingDto } from './planner-scheduling.dto';

export class CreateRecurrenceDto extends PlannerSchedulingDto {
  @IsUUID()
  routineId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(7)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(7, { each: true })
  weekdays!: number[];

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_RECURRENCE_INTERVAL)
  interval?: number;

  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  startDate!: string;

  @IsOptional()
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  endDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_PLANNER_DESCRIPTION_LENGTH)
  description?: string | null;
}
