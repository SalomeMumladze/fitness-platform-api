import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  Max,
} from 'class-validator';

import {
  FitnessExperience,
  WorkoutLocation,
  Weekday,
} from '../../../generated/prisma/enums';

export class UpdateWorkoutPreferencesDto {
  @IsOptional()
  @IsBoolean()
  wantsWorkoutPlan?: boolean;

  @IsOptional()
  @IsEnum(FitnessExperience)
  experience?: FitnessExperience | null;

  @IsOptional()
  @IsEnum(WorkoutLocation)
  location?: WorkoutLocation | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(7)
  daysPerWeek?: number | null;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(180)
  durationMinutes?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(7)
  @IsEnum(Weekday, { each: true })
  preferredDays?: Weekday[];

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  preferredTypes?: string[];

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  equipment?: string[];
}
