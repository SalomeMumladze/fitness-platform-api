import type { PrismaClient } from '../../../src/generated/prisma/client';

import { FOODS } from './data/foods.data';

export async function seedFoods(prisma: PrismaClient) {
  const [categories, nutrients, allergens] = await Promise.all([
    prisma.foodCategory.findMany(),
    prisma.nutrient.findMany(),
    prisma.allergen.findMany(),
  ]);

  const categoryMap = new Map(categories.map((item) => [item.slug, item.id]));

  const nutrientMap = new Map(nutrients.map((item) => [item.code, item.id]));

  const allergenMap = new Map(allergens.map((item) => [item.code, item.id]));

  for (const item of FOODS) {
    const categoryId = categoryMap.get(item.category);

    if (!categoryId) {
      throw new Error(`Unknown food category: ${item.category}`);
    }

    await prisma.$transaction(async (tx) => {
      const data = {
        categoryId,
        preparation: item.preparation,
        calories: item.calories,
        protein: item.protein,
        carbohydrates: item.carbohydrates,
        fat: item.fat,
        fiber: item.fiber,
        sugar: item.sugar,
        source: item.source,
        externalId: item.externalId ?? null,
        sourceUrl: item.sourceUrl ?? null,
        isVerified: false,
      };

      const food = await tx.food.upsert({
        where: { slug: item.slug },
        create: { slug: item.slug, ...data },
        update: data,
      });

      for (const language of ['EN', 'KA'] as const) {
        const name = language === 'EN' ? item.en : item.ka;

        await tx.foodTranslation.upsert({
          where: {
            foodId_language: {
              foodId: food.id,
              language,
            },
          },
          create: {
            foodId: food.id,
            language,
            name,
          },
          update: { name },
        });
      }

      for (const [code, amount] of Object.entries(item.nutrients ?? {})) {
        const nutrientId = nutrientMap.get(code);

        if (!nutrientId) {
          throw new Error(`Unknown nutrient: ${code}`);
        }

        await tx.foodNutrient.upsert({
          where: {
            foodId_nutrientId: {
              foodId: food.id,
              nutrientId,
            },
          },
          create: {
            foodId: food.id,
            nutrientId,
            amount,
          },
          update: { amount },
        });
      }

      for (const code of item.allergens ?? []) {
        const allergenId = allergenMap.get(code);

        if (!allergenId) {
          throw new Error(`Unknown allergen: ${code}`);
        }

        await tx.foodAllergen.upsert({
          where: {
            foodId_allergenId: {
              foodId: food.id,
              allergenId,
            },
          },
          create: {
            foodId: food.id,
            allergenId,
            presence: 'CONTAINS',
          },
          update: {
            presence: 'CONTAINS',
          },
        });
      }

      const servings = [
        {
          code: '100g',
          en: '100 grams',
          ka: '100 გრამი',
          grams: 100,
        },
        ...(item.servings ?? []),
      ];

      for (const serving of servings) {
        const data = {
          grams: serving.grams,
          isDefault: serving.code === '100g',
        };

        const record = await tx.foodServing.upsert({
          where: {
            foodId_code: {
              foodId: food.id,
              code: serving.code,
            },
          },
          create: {
            foodId: food.id,
            code: serving.code,
            ...data,
          },
          update: data,
        });

        for (const language of ['EN', 'KA'] as const) {
          const name = language === 'EN' ? serving.en : serving.ka;

          await tx.foodServingTranslation.upsert({
            where: {
              servingId_language: {
                servingId: record.id,
                language,
              },
            },
            create: {
              servingId: record.id,
              language,
              name,
            },
            update: { name },
          });
        }
      }
    });
  }
}
