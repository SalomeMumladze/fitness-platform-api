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

import { RoutineSetDto } from './routine-set.dto';

export class RoutineExerciseDto {
  @IsUUID()
  exerciseId!: string;

  @IsEnum(ExerciseTrackingType)
  trackingType!: ExerciseTrackingType;

  @IsInt()
  @Min(0)
  sortOrder!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3600)
  restSeconds?: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => RoutineSetDto)
  sets!: RoutineSetDto[];
}
