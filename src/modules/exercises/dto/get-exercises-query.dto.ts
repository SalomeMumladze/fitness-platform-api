import { Transform, Type } from 'class-transformer';

import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  IsBoolean,
} from 'class-validator';
import { ExerciseVisibility } from '../types/exercise-management.types';
import {
  Language,
  ExerciseDifficulty,
  ExerciseMuscleRole,
  ExerciseLocation,
  ExerciseMechanic,
  ExerciseForce,
} from 'src/generated/prisma/client';

import { parseCsvQuery } from 'src/common/utils/parse-csv-query';

export enum ExerciseSort {
  NAME_ASC = 'NAME_ASC',
  NAME_DESC = 'NAME_DESC',
}

export class GetExercisesQueryDto {
  @IsEnum(Language)
  language: Language = Language.KA;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @Transform(({ value }) => parseCsvQuery(value))
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  muscle?: string[];

  @IsOptional()
  @Transform(({ value }) => parseCsvQuery(value))
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  equipment?: string[];

  @IsOptional()
  @IsEnum(ExerciseDifficulty)
  difficulty?: ExerciseDifficulty;

  @IsOptional()
  @Transform(({ value }) => (value === 'ALL' ? undefined : value))
  @IsEnum(ExerciseMuscleRole)
  muscleRole?: ExerciseMuscleRole;

  @IsOptional()
  @Transform(({ value }) => parseCsvQuery(value))
  @IsArray()
  @ArrayMaxSize(3)
  @IsEnum(ExerciseLocation, { each: true })
  location?: ExerciseLocation[];

  @IsOptional()
  @IsEnum(ExerciseMechanic)
  mechanic?: ExerciseMechanic;

  @IsOptional()
  @IsEnum(ExerciseForce)
  force?: ExerciseForce;

  @IsEnum(ExerciseSort)
  sort: ExerciseSort = ExerciseSort.NAME_ASC;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 30;

  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  favoritesOnly = false;

  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  customOnly = false;
  
  @IsEnum(ExerciseVisibility)
  visibility: ExerciseVisibility = ExerciseVisibility.ACTIVE;
}
