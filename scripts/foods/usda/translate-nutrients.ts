import { PrismaService } from '../../../src/prisma/prisma.service';
import { TranslationService } from '../../../src/modules/translation/translation.service';

const BATCH_SIZE = 50;

export async function translateNutrients(
  prisma: PrismaService,
  translationService: TranslationService,
  limit = 10,
): Promise<void> {
  const nutrients = await prisma.nutrient.findMany({
    where: {
      translations: {
        some: {
          language: 'EN',
        },
        none: {
          language: 'KA',
        },
      },
    },

    include: {
      translations: {
        where: {
          language: 'EN',
        },
      },
    },

    orderBy: {
      code: 'asc',
    },

    take: limit,
  });

  console.log(`[Translation] Nutrients to translate: ${nutrients.length}`);

  let processed = 0;

  for (let index = 0; index < nutrients.length; index += BATCH_SIZE) {
    const batch = nutrients.slice(index, index + BATCH_SIZE);

    const names = batch.map((nutrient) => nutrient.translations[0].name);

    const translations = await translationService.translateBatch(names, {
      sourceLanguage: 'EN',
      targetLanguage: 'KA',
    });

    await prisma.nutrientTranslation.createMany({
      data: batch.map((nutrient, index) => ({
        nutrientId: nutrient.id,
        language: 'KA',
        name: translations[index],
      })),
      skipDuplicates: true,
    });

    processed += batch.length;

    console.table(
      names.map((name, index) => ({
        EN: name,
        KA: translations[index],
      })),
    );

    console.log(`[Translation] Progress: ${processed}/${nutrients.length}`);
  }

  console.log('[Translation] Nutrients completed.');
}
