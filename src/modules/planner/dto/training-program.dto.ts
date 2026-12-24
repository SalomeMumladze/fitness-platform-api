import { Type, Transform } from 'class-transformer';

import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import {
  FitnessGoal,
  PlannerTaskType,
  TrainingProgramDifficulty,
  TrainingProgramStatus,
} from '../../../generated/prisma/enums';

import {
  MAX_TRAINING_PROGRAM_WEEKS,
  MAX_PROGRAM_WORKOUTS,
  MAX_PROGRAM_PHASES,
  MAX_PLANNER_DESCRIPTION_LENGTH,
  MAX_WORKOUT_DURATION_MINUTES,
  MAX_PLANNER_REMINDERS,
  MAX_REMINDER_MINUTES,
  PLANNER_DATE_PATTERN,
  PLANNER_TIME_PATTERN,
} from '../constants/planner.constants';

export class TrainingProgramPhaseDto {
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_PLANNER_DESCRIPTION_LENGTH)
  description?: string | null;

  @IsInt()
  @Min(1)
  @Max(MAX_TRAINING_PROGRAM_WEEKS)
  startWeek!: number;

  @IsInt()
  @Min(1)
  @Max(MAX_TRAINING_PROGRAM_WEEKS)
  endWeek!: number;

  @IsOptional()
  @IsBoolean()
  isDeload?: boolean;
}

export class TrainingProgramWorkoutDto {
  @IsEnum(PlannerTaskType)
  type!: PlannerTaskType;

  @IsOptional()
  @IsUUID()
  routineId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_PLANNER_DESCRIPTION_LENGTH)
  description?: string | null;

  @IsInt()
  @Min(1)
  @Max(MAX_TRAINING_PROGRAM_WEEKS)
  weekNumber!: number;

  @IsInt()
  @Min(1)
  @Max(7)
  weekday!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(49)
  sortOrder?: number;

  @IsOptional()
  @IsString()
  @Matches(PLANNER_TIME_PATTERN)
  scheduledTime?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_WORKOUT_DURATION_MINUTES)
  estimatedDurationMinutes?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(MAX_PLANNER_REMINDERS)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(MAX_REMINDER_MINUTES, { each: true })
  reminderMinutes?: number[];
}

export class SaveTrainingProgramDto {
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_PLANNER_DESCRIPTION_LENGTH)
  description?: string | null;

  @IsOptional()
  @IsEnum(TrainingProgramDifficulty)
  difficulty?: TrainingProgramDifficulty;

  @IsOptional()
  @IsEnum(FitnessGoal)
  goal?: FitnessGoal | null;

  @IsInt()
  @Min(1)
  @Max(MAX_TRAINING_PROGRAM_WEEKS)
  durationWeeks!: number;

  @IsOptional()
  @IsBoolean()
  isTemplate?: boolean;

  @IsArray()
  @ArrayMaxSize(MAX_PROGRAM_PHASES)
  @ValidateNested({ each: true })
  @Type(() => TrainingProgramPhaseDto)
  phases!: TrainingProgramPhaseDto[];

  @IsArray()
  @ArrayMaxSize(MAX_PROGRAM_WORKOUTS)
  @ValidateNested({ each: true })
  @Type(() => TrainingProgramWorkoutDto)
  workouts!: TrainingProgramWorkoutDto[];
}

export class TrainingProgramQueryDto {
  @IsOptional()
  @IsEnum(TrainingProgramStatus)
  status?: TrainingProgramStatus;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  search?: string;
}

export class EnrollTrainingProgramDto {
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  startDate!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  timezone?: string;
}

export class DuplicateTrainingProgramDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;
}
