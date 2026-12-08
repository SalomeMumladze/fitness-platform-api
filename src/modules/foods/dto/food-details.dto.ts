import type {
  FoodSource,
  NutrientGroup,
  NutrientUnit,
  AllergenPresence,
} from '../../../generated/prisma/client';

import type { FoodListItemDto } from './food-list-item.dto';

export interface FoodNutrientDto {
  code: string;
  name: string;
  description: string | null;
  group: NutrientGroup;
  unit: NutrientUnit;
  amount: number;
}

export interface FoodServingDto {
  id: string;
  code: string;
  name: string;
  grams: number;
  isDefault: boolean;
}

export interface FoodAllergenDto {
  code: string;
  name: string;
  presence: AllergenPresence;
}

export interface FoodDetailsDto extends FoodListItemDto {
  barcode: string | null;
  source: FoodSource;
  sourceUrl: string | null;
  externalId: string | null;
  nutrients: FoodNutrientDto[];
  servings: FoodServingDto[];
  allergens: FoodAllergenDto[];
}
