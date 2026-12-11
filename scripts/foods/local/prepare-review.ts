import 'dotenv/config';
import 'reflect-metadata';

import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';

import { ConfigService } from '@nestjs/config';

import { PrismaService } from '../../../src/prisma/prisma.service';
import { TranslationService } from '../../../src/modules/translation/translation.service';
import { GoogleTranslationProvider } from '../../../src/modules/translation/providers/google-translation.provider';

import type { LocalFood } from './local.types';

interface ReviewFood extends LocalFood {
  matches: number;
  approved: boolean;
  englishName: string;
  englishMatches?: number;
}

async function main() {
  const config = new ConfigService();
  const prisma = new PrismaService(config);

  const provider = new GoogleTranslationProvider(config);
  const translation = new TranslationService(prisma, provider);

  const path = resolve(process.cwd(), 'scripts/foods/local/review.json');

  try {
    await prisma.$connect();

    const foods = JSON.parse(readFileSync(path, 'utf8')) as ReviewFood[];

    const pending = foods.filter(
      (food) => food.matches === 0 && !food.englishName.trim(),
    );

    console.log(`Pending translations: ${pending.length}`);

    const translations = await translation.translateBatch(
      pending.map((food) => food.name),
      {
        sourceLanguage: 'KA',
        targetLanguage: 'EN',
      },
    );

    pending.forEach((food, index) => {
      food.englishName = translations[index].trim();
    });

    const candidates = foods.filter(
      (food) => food.matches === 0 && food.englishName,
    );

    const names = [
      ...new Set(candidates.map((food) => food.englishName.toLowerCase())),
    ];

    const matches = await prisma.$queryRaw<
      Array<{ name: string; count: number }>
    >`
      SELECT
        LOWER(TRIM(ft.name)) AS name,
        COUNT(DISTINCT ft."foodId")::int AS count
      FROM food_translations ft
      JOIN foods f ON f.id = ft."foodId"
      WHERE ft.language = 'EN'
        AND f."isActive" = true
        AND f."ownerId" IS NULL
        AND LOWER(TRIM(ft.name)) = ANY(${names}::text[])
      GROUP BY LOWER(TRIM(ft.name))
    `;

    const matchMap = new Map(matches.map((item) => [item.name, item.count]));

    for (const food of foods) {
      food.englishMatches = matchMap.get(food.englishName.toLowerCase()) ?? 0;

      if (food.matches > 0 || food.englishMatches > 0) {
        food.approved = false;
      }
    }

    const newCandidates = foods.filter(
      (food) =>
        food.matches === 0 &&
        food.englishMatches === 0 &&
        Boolean(food.englishName),
    );

    const temporaryPath = `${path}.tmp`;

    writeFileSync(temporaryPath, JSON.stringify(foods, null, 2) + '\n');

    renameSync(temporaryPath, path);

    console.log('Review prepared successfully.');
    console.log(`Total foods: ${foods.length}`);
    console.log(
      `Georgian matches: ${foods.filter((f) => f.matches > 0).length}`,
    );
    console.log(
      `English matches: ${foods.filter((f) => (f.englishMatches ?? 0) > 0).length}`,
    );
    console.log(`New candidates: ${newCandidates.length}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
