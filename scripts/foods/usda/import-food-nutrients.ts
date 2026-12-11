import type { PoolClient } from 'pg';

const BATCH_SIZE = 500_000;

interface BatchResult {
  processed: string;
  imported: string;
  last_id: string | null;
}

export async function importFoodNutrients(client: PoolClient): Promise<void> {
  console.log('[USDA] Importing food nutrients...');
  console.time('[USDA] Food nutrients import');

  try {
    await client.query(`
      CREATE INDEX IF NOT EXISTS usda_food_nutrients_id_idx
      ON usda_staging.food_nutrients (id)
    `);

    const { rows: counts } = await client.query<{
      total: string;
    }>(`
      SELECT COUNT(*)::text AS total
      FROM usda_staging.food_nutrients
      WHERE id IS NOT NULL
    `);

    const total = Number(counts[0].total);

    if (!total) {
      throw new Error('USDA food nutrients staging table is empty.');
    }

    console.log(`[USDA] Source records: ${total.toLocaleString('en-US')}`);

    console.log('[USDA] Creating food lookup...');

    await client.query(`
      CREATE TEMP TABLE usda_food_lookup
      ON COMMIT DROP
      AS
      SELECT
        id AS food_id,
        "externalId"::bigint AS fdc_id
      FROM public.foods
      WHERE source = 'USDA'
        AND "externalId" ~ '^[0-9]+$'
    `);

    await client.query(`
      CREATE UNIQUE INDEX
      ON usda_food_lookup (fdc_id)
    `);

    await client.query(`
      ANALYZE usda_food_lookup
    `);

    let processed = 0;
    let imported = 0;
    let lastId = '0';

    while (true) {
      const { rows } = await client.query<BatchResult>(
        `
          WITH batch AS MATERIALIZED (
            SELECT
              id,
              fdc_id,
              nutrient_id,
              amount
            FROM usda_staging.food_nutrients
            WHERE id > $1::bigint
            ORDER BY id
            LIMIT $2
          ),
          mapped AS (
            SELECT DISTINCT ON (
              food.food_id,
              nutrient.id
            )
              food.food_id,
              nutrient.id AS nutrient_id,
              batch.amount
            FROM batch
            JOIN usda_food_lookup food
              ON food.fdc_id = batch.fdc_id
            JOIN public.nutrients nutrient
              ON nutrient."usdaId" = batch.nutrient_id
            WHERE batch.amount IS NOT NULL
              AND batch.amount >= 0
              AND batch.amount < 'Infinity'::double precision
            ORDER BY
              food.food_id,
              nutrient.id,
              batch.id DESC
          ),
          inserted AS (
            INSERT INTO public.food_nutrients (
              id,
              "foodId",
              "nutrientId",
              amount
            )
            SELECT
              gen_random_uuid(),
              food_id,
              nutrient_id,
              amount
            FROM mapped

            ON CONFLICT ("foodId", "nutrientId")
            DO UPDATE SET
              amount = EXCLUDED.amount

            RETURNING id
          )
          SELECT
            (SELECT COUNT(*) FROM batch)::text AS processed,
            (SELECT COUNT(*) FROM inserted)::text AS imported,
            (SELECT MAX(id) FROM batch)::text AS last_id
        `,
        [lastId, BATCH_SIZE],
      );

      const result = rows[0];
      const batchCount = Number(result.processed);

      if (!batchCount || !result.last_id) {
        break;
      }

      processed += batchCount;
      imported += Number(result.imported);
      lastId = result.last_id;

      const progress = ((processed / total) * 100).toFixed(2);

      console.log(
        `[USDA] Food nutrients: ` +
          `${processed.toLocaleString('en-US')} / ` +
          `${total.toLocaleString('en-US')} ` +
          `(${progress}%) | ` +
          `Upserted: ${imported.toLocaleString('en-US')}`,
      );
    }

    console.table({
      total,
      processed,
      upserted: imported,
      skippedOrDeduplicated: processed - imported,
    });

    console.log('[USDA] Food nutrients imported successfully.');
  } finally {
    console.timeEnd('[USDA] Food nutrients import');
  }
}
