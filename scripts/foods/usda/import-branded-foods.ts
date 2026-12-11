import type { PoolClient } from "pg";

const BATCH_SIZE = 50_000;

interface BatchResult {
  processed: string;
  updated: string;
  last_id: string | null;
}

export async function importBrandedFoods(
  client: PoolClient,
): Promise<void> {
  console.log("[USDA] Importing branded foods...");
  console.time("[USDA] Branded foods import");

  try {
    const { rows: counts } = await client.query<{
      total: string;
    }>(`
      SELECT COUNT(DISTINCT fdc_id)::text AS total
      FROM usda_staging.branded_foods
    `);

    const total = Number(counts[0].total);

    if (!total) {
      throw new Error("USDA branded foods staging table is empty.");
    }

    let processed = 0;
    let updated = 0;
    let lastId = "0";

    while (true) {
      const { rows } = await client.query<BatchResult>(
        `
          WITH batch AS MATERIALIZED (
            SELECT DISTINCT ON (fdc_id)
              fdc_id,
              brand_owner,
              brand_name,
              gtin_upc,
              ingredients,
              market_country,
              modified_date,
              discontinued_date
            FROM usda_staging.branded_foods
            WHERE fdc_id > $1::bigint
            ORDER BY
              fdc_id,
              modified_date DESC NULLS LAST,
              available_date DESC NULLS LAST,
              brand_name NULLS LAST,
              gtin_upc NULLS LAST,
              ingredients NULLS LAST
            LIMIT $2
          ),
          updated_foods AS (
            UPDATE public.foods AS food
            SET
              brand = COALESCE(
                NULLIF(TRIM(batch.brand_name), ''),
                NULLIF(TRIM(batch.brand_owner), ''),
                food.brand
              ),
              barcode = COALESCE(
                NULLIF(TRIM(batch.gtin_upc), ''),
                food.barcode
              ),
              "marketCountry" = COALESCE(
                NULLIF(TRIM(batch.market_country), ''),
                food."marketCountry"
              ),
              "sourceUpdatedAt" = COALESCE(
                batch.modified_date,
                food."sourceUpdatedAt"
              ),
              "discontinuedAt" = batch.discontinued_date,
              "updatedAt" = NOW()
            FROM batch
            WHERE food.source = 'USDA'
              AND food."dataType" = 'BRANDED'
              AND food."externalId" = batch.fdc_id::text
            RETURNING
              food.id,
              food."externalId"
          ),
          updated_translations AS (
            UPDATE public.food_translations AS translation
            SET
              ingredients = NULLIF(
                TRIM(batch.ingredients),
                ''
              )
            FROM updated_foods
            JOIN batch
              ON batch.fdc_id::text =
                updated_foods."externalId"
            WHERE translation."foodId" = updated_foods.id
              AND translation.language = 'EN'
              AND translation.source = 'ORIGINAL'
              AND translation.status <> 'VERIFIED'
              AND NULLIF(TRIM(batch.ingredients), '') IS NOT NULL
            RETURNING translation.id
          )
          SELECT
            (SELECT COUNT(*) FROM batch)::text AS processed,
            (SELECT COUNT(*) FROM updated_foods)::text AS updated,
            (SELECT MAX(fdc_id) FROM batch)::text AS last_id
        `,
        [lastId, BATCH_SIZE],
      );

      const result = rows[0];
      const batchCount = Number(result.processed);

      if (!batchCount || !result.last_id) {
        break;
      }

      processed += batchCount;
      updated += Number(result.updated);
      lastId = result.last_id;

      const progress = ((processed / total) * 100).toFixed(2);

      console.log(
        `[USDA] Branded foods: ` +
          `${processed.toLocaleString("en-US")} / ` +
          `${total.toLocaleString("en-US")} ` +
          `(${progress}%)`,
      );
    }

    console.table({
      total,
      processed,
      updated,
      skipped: processed - updated,
    });

    console.log("[USDA] Branded foods imported successfully.");
  } finally {
    console.timeEnd("[USDA] Branded foods import");
  }
}
