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

import { DietType } from '../../../generated/prisma/enums';

export class UpdateNutritionPreferencesDto {
  @IsOptional()
  @IsBoolean()
  wantsNutritionPlan?: boolean;

  @IsOptional()
  @IsEnum(DietType)
  dietType?: DietType | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  mealsPerDay?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  allergies?: string[];

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  intolerances?: string[];

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  dislikedFoods?: string[];
}
