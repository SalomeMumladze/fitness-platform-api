import { Language, Prisma } from '../../../generated/prisma/client';

import type { FoodListItemDto } from '../dto/food-list-item.dto';

export const foodListSelect = (language: Language) =>
  ({
    id: true,
    slug: true,
    imageUrl: true,
    brand: true,
    preparation: true,
    source: true,
    dataType: true,
    isVerified: true,

    calories: true,
    protein: true,
    carbohydrates: true,
    fat: true,
    fiber: true,
    sugar: true,

    ownerId: true,

    translations: {
      where: {
        language: {
          in: [Language.KA, Language.EN],
        },
      },
      select: {
        language: true,
        name: true,
        description: true,
      },
    },

    category: {
      select: {
        id: true,
        slug: true,
        imageUrl: true,
        icon: true,

        translations: {
          where: {
            language: {
              in: [Language.KA, Language.EN],
            },
          },
          select: {
            language: true,
            name: true,
            description: true,
          },
        },
      },
    },
  }) satisfies Prisma.FoodSelect;

type FoodListRecord = Prisma.FoodGetPayload<{
  select: ReturnType<typeof foodListSelect>;
}>;

const getTranslation = <T extends { language: Language }>(
  translations: T[],
  language: Language,
): T | undefined =>
  translations.find((item) => item.language === language) ??
  translations.find((item) => item.language === Language.EN) ??
  translations[0];

export const mapFoodListItem = (
  food: FoodListRecord,
  language: Language,
): FoodListItemDto => {
  const translation = getTranslation(food.translations, language);

  const categoryTranslation = getTranslation(
    food.category.translations,
    language,
  );

  return {
    id: food.id,
    slug: food.slug,

    name: translation?.name ?? food.slug,
    description: translation?.description ?? null,

    imageUrl: food.imageUrl,
    brand: food.brand,
    preparation: food.preparation,
    source: food.source,
    dataType: food.dataType,
    isVerified: food.isVerified,

    calories: food.calories,
    protein: food.protein,
    carbohydrates: food.carbohydrates,
    fat: food.fat,
    fiber: food.fiber,
    sugar: food.sugar,

    servingGrams: 100,

    isCustom: food.ownerId !== null,

    category: {
      id: food.category.id,
      slug: food.category.slug,
      imageUrl: food.category.imageUrl,
      icon: food.category.icon,
      name: categoryTranslation?.name ?? food.category.slug,
      description: categoryTranslation?.description ?? null,
    },
  };
};
