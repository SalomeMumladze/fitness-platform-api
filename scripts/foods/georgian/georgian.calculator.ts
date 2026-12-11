import type { PoolClient } from 'pg';
import type { GeorgianFood } from './georgian.types';

interface IngredientNutrient {
  externalId: string;
  nutrientId: string;
  code: string;
  amount: number;
}

export const calculateNutrition = async (
  client: PoolClient,
  food: GeorgianFood,
) => {
  if (
    !Number.isFinite(food.cookedWeightGrams) ||
    food.cookedWeightGrams <= 0 ||
    !food.ingredients.length
  ) {
    throw new Error(`Invalid recipe: ${food.code}`);
  }

  const ingredientWeights = new Map<string, number>();

  for (const ingredient of food.ingredients) {
    if (!Number.isFinite(ingredient.grams) || ingredient.grams <= 0) {
      throw new Error(`Invalid ingredient: ${food.code}`);
    }

    ingredientWeights.set(
      ingredient.usdaFdcId,
      (ingredientWeights.get(ingredient.usdaFdcId) ?? 0) + ingredient.grams,
    );
  }

  const { rows } = await client.query<IngredientNutrient>(
    `
      SELECT
        f."externalId",
        fn."nutrientId",
        n.code,
        fn.amount
      FROM foods f
      JOIN food_nutrients fn ON fn."foodId" = f.id
      JOIN nutrients n ON n.id = fn."nutrientId"
      WHERE f.source = 'USDA'
        AND f."externalId" = ANY($1::text[])
    `,
    [[...ingredientWeights.keys()]],
  );

  const foundIds = new Set(rows.map((row) => row.externalId));

  for (const id of ingredientWeights.keys()) {
    if (!foundIds.has(id)) {
      throw new Error(`USDA ingredient not found: ${id}`);
    }
  }

  const totals = new Map<
    string,
    {
      nutrientId: string;
      code: string;
      amount: number;
      ingredients: Set<string>;
    }
  >();

  for (const row of rows) {
    if (!Number.isFinite(row.amount) || row.amount < 0) {
      continue;
    }

    const grams = ingredientWeights.get(row.externalId)!;

    const nutrient = totals.get(row.nutrientId) ?? {
      nutrientId: row.nutrientId,
      code: row.code,
      amount: 0,
      ingredients: new Set<string>(),
    };

    nutrient.amount += (row.amount * grams) / 100;
    nutrient.ingredients.add(row.externalId);

    totals.set(row.nutrientId, nutrient);
  }

  const nutrients = [...totals.values()]
    .filter((item) => item.ingredients.size === ingredientWeights.size)
    .map(({ nutrientId, code, amount }) => ({
      nutrientId,
      code,
      amount: Number(((amount / food.cookedWeightGrams) * 100).toFixed(6)),
    }));

  const getAmount = (...codes: string[]) => {
    for (const code of codes) {
      const nutrient = nutrients.find((item) => item.code === code);

      if (nutrient) return nutrient.amount;
    }

    return null;
  };

  const energyKj = getAmount('energy-kj');

  return {
    calories:
      getAmount(
        'energy',
        'energy-atwater-specific',
        'energy-atwater-general',
      ) ?? (energyKj === null ? null : energyKj / 4.184),

    protein: getAmount('protein'),
    carbohydrates: getAmount('carbohydrates', 'usda-1050'),
    fat: getAmount('fat'),
    fiber: getAmount('fiber'),
    sugar: getAmount('sugar', 'usda-1063'),

    nutrients,
  };
};
