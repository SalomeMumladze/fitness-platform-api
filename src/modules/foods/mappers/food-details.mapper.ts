import { Language, Prisma } from '../../../generated/prisma/client';

import type { FoodDetailsDto } from '../dto/food-details.dto';

import { mapFoodListItem, foodListSelect } from './food-list.mapper';

const translationWhere = (language: Language) => ({
  language: {
    in: [language, Language.EN],
  },
});

const getTranslation = <T extends { language: Language }>(
  translations: T[],
  language: Language,
): T | undefined =>
  translations.find((item) => item.language === language) ??
  translations.find((item) => item.language === Language.EN);

export const foodDetailsSelect = (language: Language) =>
  ({
    ...foodListSelect(language),

    barcode: true,
    source: true,
    sourceUrl: true,
    externalId: true,

    nutrients: {
      select: {
        amount: true,

        nutrient: {
          select: {
            code: true,
            group: true,
            unit: true,

            translations: {
              where: translationWhere(language),
              select: {
                language: true,
                name: true,
                description: true,
              },
            },
          },
        },
      },

      orderBy: [{ nutrient: { sortOrder: 'asc' } }, { id: 'asc' }],
    },

    servings: {
      select: {
        id: true,
        code: true,
        grams: true,
        isDefault: true,

        translations: {
          where: translationWhere(language),
          select: {
            language: true,
            name: true,
          },
        },
      },

      orderBy: [{ isDefault: 'desc' }, { grams: 'asc' }, { id: 'asc' }],
    },

    allergens: {
      select: {
        presence: true,

        allergen: {
          select: {
            code: true,

            translations: {
              where: translationWhere(language),
              select: {
                language: true,
                name: true,
              },
            },
          },
        },
      },
    },
  }) satisfies Prisma.FoodSelect;

type FoodDetailsRecord = Prisma.FoodGetPayload<{
  select: ReturnType<typeof foodDetailsSelect>;
}>;

export const mapFoodDetails = (
  food: FoodDetailsRecord,
  language: Language,
): FoodDetailsDto => ({
  ...mapFoodListItem(food, language),

  barcode: food.barcode,
  source: food.source,
  sourceUrl: food.sourceUrl,
  externalId: food.externalId,

  nutrients: food.nutrients.map(({ amount, nutrient }) => {
    const translation = getTranslation(nutrient.translations, language);

    return {
      code: nutrient.code,
      name: translation?.name ?? nutrient.code,
      description: translation?.description ?? null,
      group: nutrient.group,
      unit: nutrient.unit,
      amount,
    };
  }),

  servings: food.servings.map((serving) => {
    const translation = getTranslation(serving.translations, language);

    return {
      id: serving.id,
      code: serving.code,
      name: translation?.name ?? serving.code,
      grams: serving.grams,
      isDefault: serving.isDefault,
    };
  }),

  allergens: food.allergens.map(({ presence, allergen }) => {
    const translation = getTranslation(allergen.translations, language);

    return {
      code: allergen.code,
      name: translation?.name ?? allergen.code,
      presence,
    };
  }),
});
