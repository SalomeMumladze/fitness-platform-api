import type {
  USDA_FILES,
  USDA_FOOD_TYPES,
} from "./usda.constants";

export type UsdaFile =
  (typeof USDA_FILES)[keyof typeof USDA_FILES];

export type UsdaFoodType =
  (typeof USDA_FOOD_TYPES)[number];

export interface UsdaFoodRow {
  fdc_id: string;
  data_type: string;
  description: string;
  food_category_id: string;
  publication_date: string;
}

export interface UsdaNutrientRow {
  id: string;
  name: string;
  unit_name: string;
  nutrient_nbr: string;
  rank: string;
}

export interface UsdaFoodNutrientRow {
  id: string;
  fdc_id: string;
  nutrient_id: string;
  amount: string;
  data_points: string;
  derivation_id: string;
  min: string;
  max: string;
  median: string;
  loq: string;
  footnote: string;
  min_year_acquired: string;
  percent_daily_value: string;
}

export interface UsdaCategoryRow {
  id: string;
  code: string;
  description: string;
}

export interface UsdaMeasureUnitRow {
  id: string;
  name: string;
}

export interface UsdaServingRow {
  id: string;
  fdc_id: string;
  seq_num: string;
  amount: string;
  measure_unit_id: string;
  portion_description: string;
  modifier: string;
  gram_weight: string;
  data_points: string;
  footnote: string;
  min_year_acquired: string;
}

export interface UsdaBrandedFoodRow {
  fdc_id: string;
  brand_owner: string;
  brand_name: string;
  subbrand_name: string;
  gtin_upc: string;
  ingredients: string;
  serving_size: string;
  serving_size_unit: string;
  household_serving_fulltext: string;
  branded_food_category: string;
  market_country: string;
  package_weight: string;
  modified_date: string;
  available_date: string;
  discontinued_date: string;
}

export interface UsdaSurveyFoodRow {
  fdc_id: string;
  food_code: string;
  wweia_category_code: string;
  start_date: string;
  end_date: string;
}

export interface UsdaSurveyCategoryRow {
  wweia_food_category: string;
  wweia_food_category_description: string;
}