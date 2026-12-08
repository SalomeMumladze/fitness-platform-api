import { Language, Prisma } from '../../../generated/prisma/client';

import type { FoodDetailsDto } from '../dto/food-details.dto';

import { mapFoodListItem, foodListSelect } from './food-list.mapper';

// Select all fields required by the food details page.
export const foodDetailsSelect = (language: Language) =>
  ({
    ...foodListSelect(language),

    barcode: true,
    source: true,
    sourceUrl: true,
    externalId: true,

    // Select nutritional values and localized nutrient names.
    nutrients: {
      select: {
        amount: true,

        nutrient: {
          select: {
            code: true,
            group: true,
            unit: true,

            translations: {
              where: { language },
              select: {
                name: true,
                description: true,
              },
            },
          },
        },
      },

      orderBy: [{ nutrient: { sortOrder: 'asc' } }, { id: 'asc' }],
    },

    // Select available serving sizes.
    servings: {
      select: {
        id: true,
        code: true,
        grams: true,
        isDefault: true,

        translations: {
          where: { language },
          select: {
            name: true,
          },
        },
      },

      orderBy: [{ isDefault: 'desc' }, { grams: 'asc' }, { id: 'asc' }],
    },

    // Select allergen information.
    allergens: {
      select: {
        presence: true,

        allergen: {
          select: {
            code: true,

            translations: {
              where: { language },
              select: {
                name: true,
              },
            },
          },
        },
      },
    },
  }) satisfies Prisma.FoodSelect;

// Infer the selected Prisma record type.
type FoodDetailsRecord = Prisma.FoodGetPayload<{
  select: ReturnType<typeof foodDetailsSelect>;
}>;

// Transform the complete food record.
export const mapFoodDetails = (food: FoodDetailsRecord): FoodDetailsDto => ({
  ...mapFoodListItem(food),

  barcode: food.barcode,
  source: food.source,
  sourceUrl: food.sourceUrl,
  externalId: food.externalId,

  nutrients: food.nutrients.map(({ amount, nutrient }) => ({
    code: nutrient.code,

    name: nutrient.translations[0]?.name ?? nutrient.code,

    description: nutrient.translations[0]?.description ?? null,

    group: nutrient.group,
    unit: nutrient.unit,
    amount,
  })),

  servings: food.servings.map((serving) => ({
    id: serving.id,
    code: serving.code,

    name: serving.translations[0]?.name ?? serving.code,

    grams: serving.grams,
    isDefault: serving.isDefault,
  })),

  allergens: food.allergens.map(({ presence, allergen }) => ({
    code: allergen.code,

    name: allergen.translations[0]?.name ?? allergen.code,

    presence,
  })),
});
