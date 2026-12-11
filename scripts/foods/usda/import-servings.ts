import type { PoolClient } from 'pg';

export async function importServings(client: PoolClient): Promise<void> {
  console.log('[USDA] Importing food servings...');
  console.time('[USDA] Servings import');

  try {
    // USDA standard food portions
    const portions = await client.query(`
      WITH source_portions AS (
        SELECT DISTINCT ON (portion.id)
          food.id AS food_id,
          'usda-portion-' || portion.id AS code,
          portion.gram_weight AS grams,
          COALESCE(
            NULLIF(TRIM(portion.portion_description), ''),
            NULLIF(
              CONCAT_WS(
                ' ',
                portion.amount::text,
                CASE
                  WHEN LOWER(unit.name) NOT IN (
                    'undetermined',
                    'undefined'
                  )
                  THEN unit.name
                END,
                NULLIF(TRIM(portion.modifier), '')
              ),
              ''
            ),
            portion.gram_weight::text || ' g'
          ) AS name
        FROM usda_staging.servings portion
        JOIN public.foods food
          ON food.source = 'USDA'
          AND food."externalId" = portion.fdc_id::text
        LEFT JOIN usda_staging.measure_units unit
          ON unit.id = portion.measure_unit_id
        WHERE portion.id IS NOT NULL
          AND portion.gram_weight > 0
          AND portion.gram_weight < 'Infinity'::double precision
        ORDER BY portion.id, food.id
      ),
      imported AS (
        INSERT INTO public.food_servings (
          id,
          "foodId",
          code,
          grams,
          "isDefault"
        )
        SELECT
          gen_random_uuid(),
          food_id,
          code,
          grams,
          FALSE
        FROM source_portions
        ON CONFLICT ("foodId", code)
        DO UPDATE SET
          grams = EXCLUDED.grams
        RETURNING id, "foodId", code
      )
      INSERT INTO public.food_serving_translations (
        id,
        "servingId",
        language,
        name
      )
      SELECT
        gen_random_uuid(),
        imported.id,
        'EN'::"Language",
        source_portions.name
      FROM imported
      JOIN source_portions
        ON source_portions.food_id = imported."foodId"
        AND source_portions.code = imported.code
      ON CONFLICT ("servingId", language)
      DO NOTHING
    `);

    console.log(`[USDA] Standard portion translations: ${portions.rowCount}`);

    // Branded food serving sizes measured in grams
    const branded = await client.query(`
      WITH source_servings AS (
        SELECT DISTINCT ON (brand.fdc_id)
          food.id AS food_id,
          brand.serving_size AS grams,
          COALESCE(
            NULLIF(TRIM(brand.household_serving_fulltext), ''),
            brand.serving_size::text || ' g'
          ) AS name
        FROM usda_staging.branded_foods brand
        JOIN public.foods food
          ON food.source = 'USDA'
          AND food."externalId" = brand.fdc_id::text
          AND food."dataType" = 'BRANDED'
        WHERE LOWER(TRIM(brand.serving_size_unit))
          IN ('g', 'gram', 'grams')
          AND brand.serving_size > 0
          AND brand.serving_size < 'Infinity'::double precision
        ORDER BY
          brand.fdc_id,
          brand.modified_date DESC NULLS LAST,
          brand.available_date DESC NULLS LAST
      ),
      imported AS (
        INSERT INTO public.food_servings (
          id,
          "foodId",
          code,
          grams,
          "isDefault"
        )
        SELECT
          gen_random_uuid(),
          food_id,
          'branded-serving',
          grams,
          FALSE
        FROM source_servings
        ON CONFLICT ("foodId", code)
        DO UPDATE SET
          grams = EXCLUDED.grams
        RETURNING id, "foodId"
      )
      INSERT INTO public.food_serving_translations (
        id,
        "servingId",
        language,
        name
      )
      SELECT
        gen_random_uuid(),
        imported.id,
        'EN'::"Language",
        source_servings.name
      FROM imported
      JOIN source_servings
        ON source_servings.food_id = imported."foodId"
      ON CONFLICT ("servingId", language)
      DO NOTHING
    `);

    console.log(`[USDA] Branded serving translations: ${branded.rowCount}`);

    console.log('[USDA] Servings imported successfully.');
  } finally {
    console.timeEnd('[USDA] Servings import');
  }
}
