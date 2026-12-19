import { IsEnum, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';

import { WorkoutSetType } from '../../../../generated/prisma/enums';

export class RoutineSetDto {
  @IsInt()
  @Min(0)
  sortOrder!: number;

  @IsOptional()
  @IsEnum(WorkoutSetType)
  type?: WorkoutSetType;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(99999.999)
  weight?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  reps?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  maxReps?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(86400)
  durationSeconds?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999.999)
  distanceMeters?: number;
}
