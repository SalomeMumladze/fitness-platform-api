import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsArray,
  IsString,
  ArrayUnique,
  ArrayMaxSize,
  MaxLength,
  ValidateIf,
  Min,
  Max,
} from 'class-validator';

import { DietType } from '../../../generated/prisma/enums';

export class NutritionDto {
  @IsBoolean()
  wantsNutritionPlan!: boolean;

  @ValidateIf(
    (dto: NutritionDto) => dto.wantsNutritionPlan || dto.dietType != null,
  )
  @IsEnum(DietType)
  dietType?: DietType | null;

  @ValidateIf(
    (dto: NutritionDto) => dto.wantsNutritionPlan || dto.mealsPerDay != null,
  )
  @IsInt()
  @Min(2)
  @Max(6)
  mealsPerDay?: number | null;

  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  allergies!: string[];

  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  intolerances!: string[];

  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  dislikedFoods!: string[];
}
