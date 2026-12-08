import type { PrismaClient } from '../../../src/generated/prisma/client';

import { FOOD_CATEGORIES } from './data/categories.data';

export async function seedFoodCategories(prisma: PrismaClient) {
  for (const [sortOrder, item] of FOOD_CATEGORIES.entries()) {
    const category = await prisma.foodCategory.upsert({
      where: { slug: item.slug },
      create: { slug: item.slug, sortOrder },
      update: { sortOrder },
    });

    for (const language of ['EN', 'KA'] as const) {
      const name = language === 'EN' ? item.en : item.ka;

      await prisma.foodCategoryTranslation.upsert({
        where: {
          categoryId_language: {
            categoryId: category.id,
            language,
          },
        },
        create: {
          categoryId: category.id,
          language,
          name,
        },
        update: { name },
      });
    }
  }
}
