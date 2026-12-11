import 'dotenv/config';
import 'reflect-metadata';

import { ConfigService } from '@nestjs/config';

import { PrismaService } from '../../../src/prisma/prisma.service';
import { TranslationService } from '../../../src/modules/translation/translation.service';
import { GoogleTranslationProvider } from '../../../src/modules/translation/providers/google-translation.provider';

import { FoodDataType } from '../../../src/generated/prisma/enums';

import { translateNutrients } from './translate-nutrients';
import { translateFoods } from './translate-foods';
import { translateBrandedFoods } from './translate-branded-foods';
import { translateServings } from './translate-servings';

const SUPPORTED_TYPES = new Set<FoodDataType>([
  'FOUNDATION',
  'SR_LEGACY',
  'SURVEY',
  'BRANDED',
]);

function parsePositiveInteger(value: string, name: string): number {
  const number = Number(value);

  if (!Number.isSafeInteger(number) || number <= 0) {
    throw new Error(`Invalid ${name}.`);
  }

  return number;
}

async function main(): Promise<void> {
  const [
    target = 'nutrients',
    limitArg = '10',
    typeArg = 'FOUNDATION',
    charactersArg = '10000',
  ] = process.argv.slice(2);

  const limit = parsePositiveInteger(limitArg, 'limit');

  const maxCharacters = parsePositiveInteger(charactersArg, 'character limit');

  if (!['nutrients', 'foods', 'branded', 'servings'].includes(target)) {
    throw new Error('Invalid translation target.');
  }

  const dataType = typeArg.toUpperCase() as FoodDataType;

  if (target === 'foods' && !SUPPORTED_TYPES.has(dataType)) {
    throw new Error('Invalid food data type.');
  }

  const configService = new ConfigService();

  const prisma = new PrismaService(configService);

  const provider = new GoogleTranslationProvider(configService);

  const translationService = new TranslationService(prisma, provider);

  try {
    await prisma.$connect();

    switch (target) {
      case 'nutrients':
        await translateNutrients(prisma, translationService, limit);
        break;

      case 'foods':
        await translateFoods(prisma, translationService, {
          dataType,
          limit,
          maxCharacters,
        });
        break;
      case 'branded':
        await translateBrandedFoods(prisma, translationService, {
          limit,
          maxCharacters,
        });
        break;
      case 'servings':
        await translateServings(prisma, translationService, {
          limit,
          maxCharacters,
        });
        break;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('[Translation] Failed:', error);
  process.exitCode = 1;
});
