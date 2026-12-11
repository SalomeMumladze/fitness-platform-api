import type { PrismaService } from '../../../src/prisma/prisma.service';
import type { TranslationService } from '../../../src/modules/translation/translation.service';
import type { FoodDataType } from '../../../src/generated/prisma/enums';

const BATCH_SIZE = 50;

interface TranslateFoodsOptions {
  dataType: FoodDataType;
  limit: number;
  maxCharacters: number;
}

export async function translateFoods(
  prisma: PrismaService,
  translationService: TranslationService,
  options: TranslateFoodsOptions,
): Promise<void> {
  let processed = 0;
  let characters = 0;

  console.time('[Foods] Translation time');

  while (processed < options.limit) {
    const foods = await prisma.food.findMany({
      where: {
        source: 'USDA',
        dataType: options.dataType,
        isActive: true,

        translations: {
          some: {
            language: 'EN',
          },
          none: {
            language: 'KA',
          },
        },
      },

      select: {
        id: true,
        translations: {
          where: {
            language: 'EN',
          },
          select: {
            name: true,
          },
        },
      },

      orderBy: {
        id: 'asc',
      },

      take: Math.min(BATCH_SIZE, options.limit - processed),
    });

    if (!foods.length) break;

    const names = foods.map((food) => food.translations[0].name.trim());

    const batchCharacters = [...new Set(names)].reduce(
      (total, name) => total + Array.from(name).length,
      0,
    );

    if (characters + batchCharacters > options.maxCharacters) {
      console.log('[Foods] Character limit reached.');
      break;
    }

    const translations = await translationService.translateBatch(names, {
      sourceLanguage: 'EN',
      targetLanguage: 'KA',
    });

    await prisma.foodTranslation.createMany({
      data: foods.map((food, index) => ({
        foodId: food.id,
        language: 'KA',
        name: translations[index],
        source: 'AUTOMATIC',
        status: 'TRANSLATED',
        translatedAt: new Date(),
      })),

      skipDuplicates: true,
    });

    processed += foods.length;
    characters += batchCharacters;

    console.log(
      `[Foods] Processed: ${processed}/${options.limit} | Characters: ${characters}/${options.maxCharacters}`,
    );

    if (options.limit <= 50) {
      console.table(
        names.map((name, index) => ({
          EN: name,
          KA: translations[index],
        })),
      );
    }
  }

  console.log(`[Foods] Completed: ${processed}`);
  console.timeEnd('[Foods] Translation time');
}
