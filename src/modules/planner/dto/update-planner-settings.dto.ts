import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsString,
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
} from '../constants/planner.constants';

export class UpdatePlannerSettingsDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MaxLength(100)
  timezone?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(MIN_WORKOUT_DURATION_MINUTES)
  @Max(MAX_WORKOUT_DURATION_MINUTES)
  defaultWorkoutDuration?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(MAX_PLANNER_REMINDERS)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(MAX_REMINDER_MINUTES, { each: true })
  defaultReminderMinutes?: number[];

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  remindersEnabled?: boolean;

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  showMuscleLoad?: boolean;

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  showInsights?: boolean;

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  showRecovery?: boolean;
}
