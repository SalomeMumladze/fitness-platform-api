import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { Language, ExerciseDifficulty } from '../../generated/prisma/client';

export enum ExerciseSort {
  NAME_ASC = 'NAME_ASC',
  NAME_DESC = 'NAME_DESC',
}

export class GetExercisesQueryDto {
  // Response language.
  @IsEnum(Language)
  language: Language = Language.KA;

  // Search exercises by name.
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  // Filter by category slug.
  @IsOptional()
  @IsString()
  category?: string;

  // Filter by muscle slug.
  @IsOptional()
  @IsString()
  muscle?: string;

  // Filter by equipment slug.
  @IsOptional()
  @IsString()
  equipment?: string;

  // Filter by difficulty level.
  @IsOptional()
  @IsEnum(ExerciseDifficulty)
  difficulty?: ExerciseDifficulty;

  // Control alphabetical ordering.
  @IsEnum(ExerciseSort)
  sort: ExerciseSort = ExerciseSort.NAME_ASC;

  // Current page number.
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  // Maximum number of items per page.
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 30;
}
