import { Language, Prisma } from '../../../generated/prisma/client';

import type { FoodListItemDto } from '../dto/food-list-item.dto';

// Select only fields required by the food list.
export const foodListSelect = (language: Language) =>
  ({
    id: true,
    slug: true,
    imageUrl: true,
    brand: true,
    preparation: true,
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
          in: [language, Language.EN],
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

        translations: {
          where: {
            language: {
              in: [language, Language.EN],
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

// Infer the selected database record.
type FoodListRecord = Prisma.FoodGetPayload<{
  select: ReturnType<typeof foodListSelect>;
}>;

// Transform the database record into a flat API response.
export const mapFoodListItem = (
  food: FoodListRecord,
  language: Language,
): FoodListItemDto => {
  const translation =
    food.translations.find((item) => item.language === language) ??
    food.translations.find((item) => item.language === Language.EN);

  const categoryTranslation =
    food.category.translations.find((item) => item.language === language) ??
    food.category.translations.find((item) => item.language === Language.EN);

  return {
    id: food.id,
    slug: food.slug,

    name: translation?.name ?? food.slug,
    description: translation?.description ?? null,

    imageUrl: food.imageUrl,
    brand: food.brand,
    preparation: food.preparation,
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
      name: categoryTranslation?.name ?? food.category.slug,
      description: categoryTranslation?.description ?? null,
    },
  };
};
