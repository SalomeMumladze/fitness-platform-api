import type { PoolClient } from 'pg';

import { USDA_CATEGORY_MAP } from './import-categories';

const SUPPORTED_TYPES = [
  'foundation_food',
  'sr_legacy_food',
  'survey_fndds_food',
  'branded_food',
];

const BATCH_SIZE = 50_000;

export async function importFoods(client: PoolClient): Promise<void> {
  console.log('[USDA] Importing foods...');
  console.time('[USDA] Foods import');

  try {
    await client.query(`
      CREATE TEMP TABLE usda_category_mapping (
        source_id TEXT PRIMARY KEY,
        category_id UUID NOT NULL
      ) ON COMMIT DROP
    `);

    await client.query(
      `
        INSERT INTO usda_category_mapping (
          source_id,
          category_id
        )
        SELECT mapping.key, category.id
        FROM jsonb_each_text($1::jsonb) AS mapping
        JOIN public.food_categories category
          ON category.slug = mapping.value
      `,
      [JSON.stringify(USDA_CATEGORY_MAP)],
    );

    const { rows: categories } = await client.query<{
      id: string;
    }>(`
      SELECT id
      FROM public.food_categories
      WHERE slug = 'uncategorized'
    `);

    const fallbackCategoryId = categories[0]?.id;

    if (!fallbackCategoryId) {
      throw new Error('Fallback food category not found.');
    }

    const { rows: counts } = await client.query<{
      total: string;
    }>(
      `
        SELECT COUNT(*)::text AS total
        FROM usda_staging.foods
        WHERE data_type = ANY($1::text[])
          AND fdc_id IS NOT NULL
          AND NULLIF(TRIM(description), '') IS NOT NULL
      `,
      [SUPPORTED_TYPES],
    );

    const total = Number(counts[0].total);

    if (!total) {
      throw new Error('No supported USDA foods found.');
    }

    console.log(`[USDA] Foods to import: ${total.toLocaleString('en-US')}`);

    let processed = 0;
    let lastId = '0';

    while (true) {
      const { rows } = await client.query<{
        processed: string;
        last_id: string | null;
      }>(
        `
          WITH batch AS MATERIALIZED (
            SELECT
              fdc_id,
              data_type,
              description,
              food_category_id,
              publication_date
            FROM usda_staging.foods
            WHERE fdc_id > $1::bigint
              AND data_type = ANY($2::text[])
              AND NULLIF(TRIM(description), '') IS NOT NULL
            ORDER BY fdc_id
            LIMIT $3
          ),
          imported AS (
            INSERT INTO public.foods (
              id,
              "categoryId",
              slug,
              source,
              "externalId",
              "dataType",
              preparation,
              "publishedAt",
              "sourceUrl",
              "importedAt",
              "isVerified",
              "isActive",
              "createdAt",
              "updatedAt"
            )
            SELECT
              gen_random_uuid(),
              COALESCE(mapping.category_id, $4::uuid),
              'usda-' || batch.fdc_id,
              'USDA'::"FoodSource",
              batch.fdc_id::text,
              CASE batch.data_type
                WHEN 'foundation_food' THEN 'FOUNDATION'
                WHEN 'sr_legacy_food' THEN 'SR_LEGACY'
                WHEN 'survey_fndds_food' THEN 'SURVEY'
                WHEN 'branded_food' THEN 'BRANDED'
                ELSE 'OTHER'
              END::"FoodDataType",
              'UNKNOWN'::"FoodPreparation",
              batch.publication_date,
              'https://fdc.nal.usda.gov/food-details/'
                || batch.fdc_id || '/nutrients',
              NOW(),
              FALSE,
              TRUE,
              NOW(),
              NOW()
            FROM batch
            LEFT JOIN usda_category_mapping mapping
              ON mapping.source_id = batch.food_category_id

            ON CONFLICT (source, "externalId")
            DO UPDATE SET
              "dataType" = EXCLUDED."dataType",
              "publishedAt" = EXCLUDED."publishedAt",
              "sourceUrl" = EXCLUDED."sourceUrl",
              "updatedAt" = NOW()

            RETURNING id, "externalId"
          ),
          translations AS (
            INSERT INTO public.food_translations (
              id,
              "foodId",
              language,
              name,
              aliases,
              source,
              status
            )
            SELECT
              gen_random_uuid(),
              imported.id,
              'EN'::"Language",
              TRIM(batch.description),
              ARRAY[]::text[],
              'ORIGINAL'::"TranslationSource",
              'TRANSLATED'::"TranslationStatus"
            FROM imported
            JOIN batch
              ON batch.fdc_id::text = imported."externalId"

            ON CONFLICT ("foodId", language)
            DO NOTHING

            RETURNING id
          )
          SELECT
            COUNT(*)::text AS processed,
            MAX(fdc_id)::text AS last_id
          FROM batch
        `,
        [lastId, SUPPORTED_TYPES, BATCH_SIZE, fallbackCategoryId],
      );

      const batchCount = Number(rows[0].processed);

      if (!batchCount || !rows[0].last_id) {
        break;
      }

      processed += batchCount;
      lastId = rows[0].last_id;

      const progress = ((processed / total) * 100).toFixed(2);

      console.log(
        `[USDA] Foods: ${processed.toLocaleString('en-US')} / ` +
          `${total.toLocaleString('en-US')} (${progress}%)`,
      );
    }

    console.table({
      total,
      processed,
    });

    console.log('[USDA] Foods imported successfully.');
  } finally {
    console.timeEnd('[USDA] Foods import');
  }
}
