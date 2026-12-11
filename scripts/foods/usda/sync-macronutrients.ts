import type { PoolClient } from 'pg';

export async function syncMacronutrients(client: PoolClient): Promise<void> {
  console.log('[USDA] Synchronizing macronutrients...');
  console.time('[USDA] Macronutrients sync');

  try {
    const result = await client.query(`
      WITH macros AS (
        SELECT
          fn."foodId",

          COALESCE(
            MAX(fn.amount) FILTER (
              WHERE n."usdaId" = 1008
            ),
            MAX(fn.amount) FILTER (
              WHERE n."usdaId" = 2048
            ),
            MAX(fn.amount) FILTER (
              WHERE n."usdaId" = 2047
            ),
            MAX(fn.amount) FILTER (
              WHERE n."usdaId" = 1062
            ) / 4.184
          ) AS calories,

          MAX(fn.amount) FILTER (
            WHERE n."usdaId" = 1003
          ) AS protein,

          COALESCE(
            MAX(fn.amount) FILTER (
              WHERE n."usdaId" = 1005
            ),
            MAX(fn.amount) FILTER (
              WHERE n."usdaId" = 1050
            )
          ) AS carbohydrates,

          MAX(fn.amount) FILTER (
            WHERE n."usdaId" = 1004
          ) AS fat,

          MAX(fn.amount) FILTER (
            WHERE n."usdaId" = 1079
          ) AS fiber,

          COALESCE(
            MAX(fn.amount) FILTER (
              WHERE n."usdaId" = 2000
            ),
            MAX(fn.amount) FILTER (
              WHERE n."usdaId" = 1063
            )
          ) AS sugar

        FROM public.food_nutrients fn

        JOIN public.nutrients n
          ON n.id = fn."nutrientId"

        JOIN public.foods f
          ON f.id = fn."foodId"
          AND f.source = 'USDA'

        WHERE n."usdaId" IN (
          1008,
          1062,
          2047,
          2048,
          1003,
          1005,
          1050,
          1004,
          1079,
          2000,
          1063
        )

        GROUP BY fn."foodId"
      )

      UPDATE public.foods AS food
      SET
        calories = macros.calories,
        protein = macros.protein,
        carbohydrates = macros.carbohydrates,
        fat = macros.fat,
        fiber = macros.fiber,
        sugar = macros.sugar,
        "updatedAt" = NOW()

      FROM macros

      WHERE food.id = macros."foodId"
        AND food.source = 'USDA'
        AND (
          food.calories,
          food.protein,
          food.carbohydrates,
          food.fat,
          food.fiber,
          food.sugar
        ) IS DISTINCT FROM (
          macros.calories,
          macros.protein,
          macros.carbohydrates,
          macros.fat,
          macros.fiber,
          macros.sugar
        )
    `);

    console.log(
      `[USDA] Updated foods: ${result.rowCount?.toLocaleString('en-US')}`,
    );

    console.log('[USDA] Macronutrients synchronized successfully.');
  } finally {
    console.timeEnd('[USDA] Macronutrients sync');
  }
}
