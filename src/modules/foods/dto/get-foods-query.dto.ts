import { Type } from 'class-transformer';

import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { IsBoolean } from 'class-validator';
import { Language, FoodPreparation } from '../../../generated/prisma/client';

export enum FoodSort {
  CREATED_AT = 'createdAt',
  CALORIES = 'calories',
  PROTEIN = 'protein',
  CARBOHYDRATES = 'carbohydrates',
  FAT = 'fat',
}

export enum FoodSortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

export class GetFoodsQueryDto {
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
  @IsEnum(FoodPreparation)
  preparation?: FoodPreparation;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxCalories?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minProtein?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxCarbohydrates?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxFat?: number;

  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  favoritesOnly: boolean = false;

  @IsEnum(FoodSort)
  sortBy: FoodSort = FoodSort.CREATED_AT;

  @IsEnum(FoodSortOrder)
  sortOrder: FoodSortOrder = FoodSortOrder.DESC;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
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
  customOnly = false;
}
