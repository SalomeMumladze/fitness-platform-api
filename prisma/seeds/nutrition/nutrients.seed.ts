import type { PrismaClient } from '../../../src/generated/prisma/client';

import { NUTRIENTS } from './data/nutrients.data';

export async function seedNutrients(prisma: PrismaClient) {
  for (const [sortOrder, item] of NUTRIENTS.entries()) {
    const data = {
      group: item.group,
      unit: item.unit,
      sortOrder,
    };

    const nutrient = await prisma.nutrient.upsert({
      where: { code: item.code },
      create: { code: item.code, ...data },
      update: data,
    });

    for (const language of ['EN', 'KA'] as const) {
      const name = language === 'EN' ? item.en : item.ka;

      await prisma.nutrientTranslation.upsert({
        where: {
          nutrientId_language: {
            nutrientId: nutrient.id,
            language,
          },
        },
        create: {
          nutrientId: nutrient.id,
          language,
          name,
        },
        update: { name },
      });
    }
  }
}
