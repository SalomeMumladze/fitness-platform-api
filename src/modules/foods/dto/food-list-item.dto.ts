import type { FoodPreparation } from '../../../generated/prisma/client';

export interface FoodCategoryDto {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  foodCount?: number;
}

export interface FoodNutritionDto {
  calories: number | null;
  protein: number | null;
  carbohydrates: number | null;
  fat: number | null;
  fiber: number | null;
  sugar: number | null;
}

export interface FoodListItemDto extends FoodNutritionDto {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  brand: string | null;
  preparation: FoodPreparation;
  servingGrams: number;
  isVerified: boolean;
  category: FoodCategoryDto;
  isCustom: boolean;
}
