import {
  IsString,
  IsOptional,
  IsNotEmpty,
  IsUUID,
  IsNumber,
  IsEnum,
  MaxLength,
  Min,
  Max,
} from 'class-validator';

import { FoodPreparation } from '../../../../generated/prisma/client';

export class CreateCustomFoodDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  brand?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsUUID()
  categoryId: string;

  @IsEnum(FoodPreparation)
  preparation: FoodPreparation;

  @IsNumber()
  @Min(0)
  @Max(1000)
  calories: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  protein: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  carbohydrates: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  fat: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  fiber?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  sugar?: number;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  barcode?: string;
}
