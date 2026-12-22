import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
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
  MAX_PLANNER_REMINDERS,
  MAX_REMINDER_MINUTES,
  MAX_WORKOUT_DURATION_MINUTES,
  MIN_WORKOUT_DURATION_MINUTES,
  PLANNER_TIME_PATTERN,
} from '../constants/planner.constants';

export class PlannerSchedulingDto {
  @IsOptional()
  @IsString()
  @Matches(PLANNER_TIME_PATTERN)
  scheduledTime?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  timezone?: string | null;

  @IsOptional()
  @IsInt()
  @Min(MIN_WORKOUT_DURATION_MINUTES)
  @Max(MAX_WORKOUT_DURATION_MINUTES)
  estimatedDurationMinutes?: number | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(MAX_PLANNER_REMINDERS)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(MAX_REMINDER_MINUTES, { each: true })
  reminderMinutes?: number[];
}
