import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import {
  Language,
  FoodPreparation,
  FoodSource,
  FoodDataType,
} from '../../../generated/prisma/client';

export enum FoodSort {
  CREATED_AT = 'createdAt',
  CALORIES = 'calories',
  PROTEIN = 'protein',
  CARBOHYDRATES = 'carbohydrates',
  FAT = 'fat',
  FIBER = 'fiber',
  SUGAR = 'sugar',
}

export enum FoodSortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

const QueryBoolean = () =>
  Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  );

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
  @IsEnum(FoodSource)
  source?: FoodSource;

  @IsOptional()
  @IsEnum(FoodDataType)
  dataType?: FoodDataType;

  @IsOptional()
  @IsEnum(FoodPreparation)
  preparation?: FoodPreparation;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minCalories?: number;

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
  maxProtein?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minCarbohydrates?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxCarbohydrates?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minFat?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxFat?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minFiber?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxFiber?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minSugar?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxSugar?: number;

  @IsOptional()
  @QueryBoolean()
  @IsBoolean()
  favoritesOnly = false;

  @IsOptional()
  @QueryBoolean()
  @IsBoolean()
  customOnly = false;

  @IsOptional()
  @QueryBoolean()
  @IsBoolean()
  verifiedOnly = false;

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
}
