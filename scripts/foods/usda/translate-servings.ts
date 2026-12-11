import type { PrismaService } from '../../../src/prisma/prisma.service';
import type { TranslationService } from '../../../src/modules/translation/translation.service';

const BATCH_SIZE = 50;

const SERVING_DICTIONARY: Record<string, string> = {
  cup: 'ჭიქა',
  tablespoon: 'სუფრის კოვზი',
  teaspoon: 'ჩაის კოვზი',
  slice: 'ნაჭერი',
  piece: 'ცალი',
  serving: 'პორცია',
  portion: 'პორცია',
  small: 'მცირე ზომის',
  medium: 'საშუალო ზომის',
  large: 'დიდი ზომის',
  gram: 'გრამი',
  grams: 'გრამი',
  ounce: 'უნცია',
  pound: 'ფუნტი',
  milliliter: 'მილილიტრი',
  bottle: 'ბოთლი',
  package: 'შეფუთვა',
  container: 'კონტეინერი',
  handful: 'მუჭა',
  scoop: 'საზომი კოვზი',
  g: 'გ',
  kg: 'კგ',
  ml: 'მლ',
  l: 'ლ',
};

interface ServingNameRow {
  name: string;
}

interface TranslateServingsOptions {
  limit: number;
  maxCharacters: number;
}

function translateFromDictionary(name: string): string | undefined {
  const normalized = name.trim().toLowerCase();

  const direct = SERVING_DICTIONARY[normalized];

  if (direct) return direct;

  const match = normalized.match(/^(\d+(?:[.,]\d+)?)\s*([a-z]+)$/);

  if (!match) return undefined;

  const [, amount, unit] = match;

  const translatedUnit = SERVING_DICTIONARY[unit];

  if (!translatedUnit) return undefined;

  return `${amount} ${translatedUnit}`;
}

export async function translateServings(
  prisma: PrismaService,
  translationService: TranslationService,
  options: TranslateServingsOptions,
): Promise<void> {
  console.time('[Servings] Translation time');

  const rows = await prisma.$queryRaw<ServingNameRow[]>`
    SELECT DISTINCT TRIM(en.name) AS name
    FROM public.food_serving_translations en
    JOIN public.food_servings s
      ON s.id = en."servingId"
    JOIN public.foods f
      ON f.id = s."foodId"
    WHERE en.language = 'EN'
      AND f.source = 'USDA'
      AND f."isActive" = TRUE
      AND TRIM(en.name) <> ''
      AND NOT EXISTS (
        SELECT 1
        FROM public.food_serving_translations ka
        WHERE ka."servingId" = en."servingId"
          AND ka.language = 'KA'
      )
    ORDER BY name
    LIMIT ${options.limit}
  `;

  let processed = 0;
  let inserted = 0;
  let characters = 0;

  console.log(`[Servings] Unique names: ${rows.length}`);

  for (let index = 0; index < rows.length; index += BATCH_SIZE) {
    const names = rows.slice(index, index + BATCH_SIZE).map(({ name }) => name);

    const results = new Map<string, string>();

    const missing: string[] = [];

    for (const name of names) {
      const translated = translateFromDictionary(name);

      if (translated) {
        results.set(name, translated);
      } else {
        missing.push(name);
      }
    }

    const batchCharacters = missing.reduce(
      (total, name) => total + Array.from(name).length,
      0,
    );

    if (characters + batchCharacters > options.maxCharacters) {
      console.log('[Servings] Character limit reached.');
      break;
    }

    if (missing.length) {
      const translations = await translationService.translateBatch(missing, {
        sourceLanguage: 'EN',
        targetLanguage: 'KA',
      });

      missing.forEach((name, index) => {
        results.set(name, translations[index]);
      });
    }

    const records = Array.from(results, ([source, translated]) => ({
      source,
      translated,
    }));

    const affected = await prisma.$executeRaw`
      INSERT INTO public.food_serving_translations (
        id,
        "servingId",
        language,
        name
      )
      SELECT
        gen_random_uuid(),
        en."servingId",
        'KA',
        mapping.translated
      FROM jsonb_to_recordset(
        ${JSON.stringify(records)}::jsonb
      ) AS mapping(source text, translated text)
      JOIN public.food_serving_translations en
        ON TRIM(en.name) = mapping.source
        AND en.language = 'EN'
      JOIN public.food_servings s
        ON s.id = en."servingId"
      JOIN public.foods f
        ON f.id = s."foodId"
      WHERE f.source = 'USDA'
        AND f."isActive" = TRUE
      ON CONFLICT ("servingId", language)
      DO NOTHING
    `;

    processed += names.length;
    inserted += affected;
    characters += batchCharacters;

    console.log(
      `[Servings] Names: ${processed}/${rows.length}` +
        ` | Inserted: ${inserted}` +
        ` | Characters: ${characters}/${options.maxCharacters}`,
    );

    if (options.limit <= 50) {
      console.table(records);
    }
  }

  console.log('[Servings] Translation completed.');

  console.timeEnd('[Servings] Translation time');
}
