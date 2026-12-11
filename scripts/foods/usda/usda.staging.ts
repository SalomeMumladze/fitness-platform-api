import type { PoolClient } from 'pg';

export async function createStagingTables(client: PoolClient): Promise<void> {
  await client.query(`
    CREATE SCHEMA IF NOT EXISTS usda_staging;

    CREATE UNLOGGED TABLE IF NOT EXISTS usda_staging.nutrients (
      id INTEGER,
      name TEXT,
      unit_name TEXT,
      nutrient_nbr TEXT,
      rank DOUBLE PRECISION
    );

    CREATE UNLOGGED TABLE IF NOT EXISTS usda_staging.categories (
      id INTEGER,
      code TEXT,
      description TEXT
    );

    CREATE UNLOGGED TABLE IF NOT EXISTS usda_staging.foods (
      fdc_id BIGINT,
      data_type TEXT,
      description TEXT,
      food_category_id TEXT,
      publication_date DATE
    );

    CREATE UNLOGGED TABLE IF NOT EXISTS usda_staging.food_nutrients (
      id BIGINT,
      fdc_id BIGINT,
      nutrient_id INTEGER,
      amount DOUBLE PRECISION,
      data_points INTEGER,
      derivation_id INTEGER,
      min DOUBLE PRECISION,
      max DOUBLE PRECISION,
      median DOUBLE PRECISION,
      loq DOUBLE PRECISION,
      footnote TEXT,
      min_year_acquired INTEGER,
      percent_daily_value DOUBLE PRECISION
    );

    CREATE UNLOGGED TABLE IF NOT EXISTS usda_staging.measure_units (
      id INTEGER,
      name TEXT
    );

    CREATE UNLOGGED TABLE IF NOT EXISTS usda_staging.servings (
      id BIGINT,
      fdc_id BIGINT,
      seq_num INTEGER,
      amount DOUBLE PRECISION,
      measure_unit_id INTEGER,
      portion_description TEXT,
      modifier TEXT,
      gram_weight DOUBLE PRECISION,
      data_points INTEGER,
      footnote TEXT,
      min_year_acquired INTEGER
    );

    CREATE UNLOGGED TABLE IF NOT EXISTS usda_staging.branded_foods (
      fdc_id BIGINT,
      brand_owner TEXT,
      brand_name TEXT,
      subbrand_name TEXT,
      gtin_upc TEXT,
      ingredients TEXT,
      not_a_significant_source_of TEXT,
      serving_size DOUBLE PRECISION,
      serving_size_unit TEXT,
      household_serving_fulltext TEXT,
      branded_food_category TEXT,
      data_source TEXT,
      package_weight TEXT,
      modified_date DATE,
      available_date DATE,
      market_country TEXT,
      discontinued_date DATE,
      preparation_state_code TEXT,
      trade_channel TEXT,
      short_description TEXT,
      material_code TEXT
    );

    CREATE UNLOGGED TABLE IF NOT EXISTS usda_staging.survey_foods (
      fdc_id BIGINT,
      food_code TEXT,
      wweia_category_code TEXT,
      start_date TEXT,
      end_date TEXT
    );

    CREATE UNLOGGED TABLE IF NOT EXISTS usda_staging.survey_categories (
      wweia_food_category TEXT,
      wweia_food_category_description TEXT
    );
  `);

  console.log('[USDA] Staging tables created.');
}

export async function truncateStagingTables(client: PoolClient): Promise<void> {
  await client.query(`
    TRUNCATE TABLE
      usda_staging.nutrients,
      usda_staging.categories,
      usda_staging.foods,
      usda_staging.food_nutrients,
      usda_staging.measure_units,
      usda_staging.servings,
      usda_staging.branded_foods,
      usda_staging.survey_foods,
      usda_staging.survey_categories;
  `);

  console.log('[USDA] Staging tables cleared.');
}

export async function createStagingIndexes(client: PoolClient): Promise<void> {
  await client.query(`
    CREATE INDEX IF NOT EXISTS usda_stg_nutrients_id_idx
      ON usda_staging.nutrients (id);

    CREATE INDEX IF NOT EXISTS usda_stg_categories_id_idx
      ON usda_staging.categories (id);

    CREATE INDEX IF NOT EXISTS usda_stg_foods_fdc_id_idx
      ON usda_staging.foods (fdc_id);

    CREATE INDEX IF NOT EXISTS usda_stg_foods_data_type_idx
      ON usda_staging.foods (data_type);

    CREATE INDEX IF NOT EXISTS usda_stg_food_nutrients_fdc_id_idx
      ON usda_staging.food_nutrients (fdc_id);

    CREATE INDEX IF NOT EXISTS usda_stg_food_nutrients_nutrient_id_idx
      ON usda_staging.food_nutrients (nutrient_id);

    CREATE INDEX IF NOT EXISTS usda_stg_branded_foods_fdc_id_idx
      ON usda_staging.branded_foods (fdc_id);

    CREATE INDEX IF NOT EXISTS usda_stg_servings_fdc_id_idx
      ON usda_staging.servings (fdc_id);

    CREATE INDEX IF NOT EXISTS usda_stg_measure_units_id_idx
      ON usda_staging.measure_units (id);

    CREATE INDEX IF NOT EXISTS usda_stg_survey_foods_fdc_id_idx
      ON usda_staging.survey_foods (fdc_id);
  `);

  console.log('[USDA] Staging indexes created.');
}

export async function dropStagingTables(client: PoolClient): Promise<void> {
  await client.query(`
    DROP SCHEMA IF EXISTS usda_staging CASCADE;
  `);

  console.log('[USDA] Staging schema removed.');
}
