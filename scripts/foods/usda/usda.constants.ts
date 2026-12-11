import { resolve } from 'node:path';

export const USDA_DATA_DIR = resolve(process.cwd(), 'data/usda');

export const USDA_FILES = {
  FOODS: 'food.csv',
  NUTRIENTS: 'nutrient.csv',
  FOOD_NUTRIENTS: 'food_nutrient.csv',
  CATEGORIES: 'food_category.csv',
  SERVINGS: 'food_portion.csv',
  MEASURE_UNITS: 'measure_unit.csv',
  BRANDED_FOODS: 'branded_food.csv',
  SURVEY_FOODS: 'survey_fndds_food.csv',
  SURVEY_CATEGORIES: 'wweia_food_category.csv',
} as const;

export const USDA_FOOD_TYPES = [
  'foundation_food',
  'sr_legacy_food',
  'survey_fndds_food',
  'branded_food',
] as const;

export const USDA_DATA_TYPE_MAP = {
  foundation_food: 'FOUNDATION',
  sr_legacy_food: 'SR_LEGACY',
  survey_fndds_food: 'SURVEY',
  branded_food: 'BRANDED',
} as const;

export const USDA_NUTRIENT_IDS = {
  ENERGY: 1008,
  ENERGY_ATWATER_GENERAL: 2047,
  ENERGY_ATWATER_SPECIFIC: 2048,
  PROTEIN: 1003,
  FAT: 1004,
  CARBOHYDRATES: 1005,
  FIBER: 1079,
  SUGAR: 2000,
} as const;

export const USDA_BATCH_SIZE = 5_000;

export const USDA_SOURCE = 'USDA';

export const USDA_LANGUAGES = {
  EN: 'EN',
  KA: 'KA',
} as const;

export const USDA_FALLBACK_CATEGORY = 'uncategorized';
