import type {
  FoodPreparation,
  FoodSource,
} from '../../../../src/generated/prisma/enums';

export interface FoodSeed {
  slug: string;
  category: string;

  en: string;
  ka: string;

  preparation: FoodPreparation;

  calories: number | null;
  protein: number | null;
  carbohydrates: number | null;
  fat: number | null;
  fiber: number | null;
  sugar: number | null;

  source: FoodSource;
  externalId?: string;
  sourceUrl?: string;

  nutrients?: Record<string, number>;

  allergens?: string[];

  servings?: {
    code: string;
    en: string;
    ka: string;
    grams: number;
  }[];
}
