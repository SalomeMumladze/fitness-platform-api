import { Type } from 'class-transformer';

import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import { ExerciseTrackingType } from '../../../../generated/prisma/enums';

import { SessionSetDto } from './session-set.dto';

export class SessionExerciseDto {
  @IsUUID()
  id!: string;

  @IsOptional()
  @IsUUID()
  exerciseId!: string | null;

  @IsEnum(ExerciseTrackingType)
  trackingType!: ExerciseTrackingType;

  @IsInt()
  @Min(0)
  @Max(49)
  sortOrder!: number;

  @IsInt()
  @Min(0)
  @Max(3600)
  restSeconds!: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => SessionSetDto)
  sets!: SessionSetDto[];
}
