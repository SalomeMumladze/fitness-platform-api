import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';

import { georgianFoods } from './data';
import { calculateNutrition } from './georgian.calculator';
import { GEORGIAN_CATEGORY_SLUG } from './georgian.constants';

export const importGeorgianFoods = async (
  client: PoolClient,
): Promise<void> => {
  const categoryResult = await client.query<{ id: string }>(
    `
      SELECT id
      FROM food_categories
      WHERE slug = $1
    `,
    [GEORGIAN_CATEGORY_SLUG],
  );

  const categoryId = categoryResult.rows[0]?.id;

  if (!categoryId) {
    throw new Error('Georgian cuisine category not found.');
  }

  for (const food of georgianFoods) {
    const nutrition = await calculateNutrition(client, food);

    if (
      [
        nutrition.calories,
        nutrition.protein,
        nutrition.carbohydrates,
        nutrition.fat,
      ].some((value) => value === null)
    ) {
      throw new Error(`Missing macronutrients: ${food.code}`);
    }

    const { rows } = await client.query<{ id: string }>(
      `
        INSERT INTO foods (
          id,
          "categoryId",
          slug,
          source,
          "externalId",
          "dataType",
          preparation,
          calories,
          protein,
          carbohydrates,
          fat,
          fiber,
          sugar,
          "isVerified",
          "isActive",
          "importedAt",
          "createdAt",
          "updatedAt"
        )
        VALUES (
          $1, $2, $3, 'GEORGIAN', $4,
          'OTHER', 'UNKNOWN',
          $5, $6, $7, $8, $9, $10,
          false, true, NOW(), NOW(), NOW()
        )
        ON CONFLICT (source, "externalId")
        DO UPDATE SET
          "categoryId" = EXCLUDED."categoryId",
          calories = EXCLUDED.calories,
          protein = EXCLUDED.protein,
          carbohydrates = EXCLUDED.carbohydrates,
          fat = EXCLUDED.fat,
          fiber = EXCLUDED.fiber,
          sugar = EXCLUDED.sugar,
          "isVerified" = false,
          "updatedAt" = NOW()
        RETURNING id
      `,
      [
        randomUUID(),
        categoryId,
        `georgian-${food.code}`,
        food.code,
        nutrition.calories,
        nutrition.protein,
        nutrition.carbohydrates,
        nutrition.fat,
        nutrition.fiber,
        nutrition.sugar,
      ],
    );

    const foodId = rows[0].id;

    // Food translations
    for (const language of ['KA', 'EN'] as const) {
      const translation = food.translations[language];

      const note =
        language === 'KA'
          ? 'კვებითი ღირებულებები შეფასებითია და ეფუძნება USDA-ს ინგრედიენტების მონაცემებს.'
          : 'Estimated nutritional values based on USDA ingredient data.';

      await client.query(
        `
          INSERT INTO food_translations (
            id,
            "foodId",
            language,
            name,
            description,
            ingredients,
            aliases,
            source,
            status
          )
          VALUES (
            $1, $2, $3, $4, $5, $6, $7,
            'MANUAL', 'TRANSLATED'
          )
          ON CONFLICT ("foodId", language)
          DO UPDATE SET
            name = EXCLUDED.name,
            description = EXCLUDED.description,
            ingredients = EXCLUDED.ingredients,
            aliases = EXCLUDED.aliases
        `,
        [
          randomUUID(),
          foodId,
          language,
          translation.name,
          `${translation.description} ${note}`,
          translation.ingredients,
          translation.aliases ?? [],
        ],
      );
    }

    // Replace calculated nutrient values
    await client.query(`DELETE FROM food_nutrients WHERE "foodId" = $1`, [
      foodId,
    ]);

    for (const nutrient of nutrition.nutrients) {
      await client.query(
        `
          INSERT INTO food_nutrients (
            id,
            "foodId",
            "nutrientId",
            amount
          )
          VALUES ($1, $2, $3, $4)
        `,
        [randomUUID(), foodId, nutrient.nutrientId, nutrient.amount],
      );
    }

    // Serving sizes
    for (const serving of food.servings) {
      if (!Number.isFinite(serving.grams) || serving.grams <= 0) {
        throw new Error(`Invalid serving: ${food.code}`);
      }

      const servingResult = await client.query<{ id: string }>(
        `
          INSERT INTO food_servings (
            id,
            "foodId",
            code,
            grams,
            "isDefault"
          )
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT ("foodId", code)
          DO UPDATE SET
            grams = EXCLUDED.grams,
            "isDefault" = EXCLUDED."isDefault"
          RETURNING id
        `,
        [
          randomUUID(),
          foodId,
          serving.code,
          serving.grams,
          serving.isDefault ?? false,
        ],
      );

      const servingId = servingResult.rows[0].id;

      for (const language of ['KA', 'EN'] as const) {
        await client.query(
          `
            INSERT INTO food_serving_translations (
              id,
              "servingId",
              language,
              name
            )
            VALUES ($1, $2, $3, $4)
            ON CONFLICT ("servingId", language)
            DO UPDATE SET name = EXCLUDED.name
          `,
          [randomUUID(), servingId, language, serving.name[language]],
        );
      }
    }

    console.log(
      `Imported: ${food.translations.EN.name} | ` +
        `${nutrition.calories?.toFixed(1)} kcal / 100g`,
    );
  }

  console.log(`Imported ${georgianFoods.length} Georgian foods.`);
};
