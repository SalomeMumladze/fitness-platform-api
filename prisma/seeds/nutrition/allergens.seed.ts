import type { PrismaClient } from '../../../src/generated/prisma/client';

import { ALLERGENS } from './data/allergens.data';

export async function seedAllergens(prisma: PrismaClient) {
  for (const item of ALLERGENS) {
    const allergen = await prisma.allergen.upsert({
      where: { code: item.code },
      create: { code: item.code },
      update: {},
    });

    for (const language of ['EN', 'KA'] as const) {
      const name = language === 'EN' ? item.en : item.ka;

      await prisma.allergenTranslation.upsert({
        where: {
          allergenId_language: {
            allergenId: allergen.id,
            language,
          },
        },
        create: {
          allergenId: allergen.id,
          language,
          name,
        },
        update: { name },
      });
    }
  }
}
