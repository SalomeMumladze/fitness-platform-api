import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

import {
  MAX_PLANNER_DESCRIPTION_LENGTH,
  MAX_RECURRENCE_INTERVAL,
  PLANNER_DATE_PATTERN,
} from '../constants/planner.constants';

import { PlannerSchedulingDto } from './planner-scheduling.dto';

export class UpdateRecurrenceDto extends PlannerSchedulingDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(7)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(7, { each: true })
  weekdays?: number[];

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(MAX_RECURRENCE_INTERVAL)
  interval?: number;

  @IsOptional()
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  endDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_PLANNER_DESCRIPTION_LENGTH)
  description?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
