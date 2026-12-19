import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

import { WorkoutSetType } from '../../../../generated/prisma/enums';

export class SessionSetDto {
  @IsUUID()
  id!: string;

  @IsInt()
  @Min(0)
  @Max(49)
  sortOrder!: number;

  @IsEnum(WorkoutSetType)
  type!: WorkoutSetType;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(99999.999)
  weight?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  reps?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(86400)
  durationSeconds?: number | null;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999.999)
  distanceMeters?: number | null;

  @IsBoolean()
  isCompleted!: boolean;
}
