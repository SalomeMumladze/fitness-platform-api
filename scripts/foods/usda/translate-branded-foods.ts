import type { PrismaService } from "../../../src/prisma/prisma.service";
import type { TranslationService } from "../../../src/modules/translation/translation.service";

const BATCH_SIZE = 50;

interface BrandedTranslationOptions {
  limit: number;
  maxCharacters: number;
}

interface FoodNameRow {
  name: string;
}

export async function translateBrandedFoods(
  prisma: PrismaService,
  translationService: TranslationService,
  options: BrandedTranslationOptions,
): Promise<void> {
  console.time("[Branded] Translation time");

  const names = await prisma.$queryRaw<FoodNameRow[]>`
    SELECT DISTINCT TRIM(en.name) AS name
    FROM public.food_translations en
    JOIN public.foods f
      ON f.id = en."foodId"
    WHERE f.source = 'USDA'
      AND f."dataType" = 'BRANDED'
      AND f."isActive" = TRUE
      AND en.language = 'EN'
      AND TRIM(en.name) <> ''
      AND NOT EXISTS (
        SELECT 1
        FROM public.food_translations ka
        WHERE ka."foodId" = f.id
          AND ka.language = 'KA'
      )
    ORDER BY name
    LIMIT ${options.limit}
  `;

  console.log(
    `[Branded] Unique names: ${names.length}`,
  );

  let processed = 0;
  let inserted = 0;
  let characters = 0;

  for (
    let index = 0;
    index < names.length;
    index += BATCH_SIZE
  ) {
    const batch = names
      .slice(index, index + BATCH_SIZE)
      .map(({ name }) => name);

    const batchCharacters = batch.reduce(
      (total, name) => total + Array.from(name).length,
      0,
    );

    if (
      characters + batchCharacters >
      options.maxCharacters
    ) {
      console.log("[Branded] Character limit reached.");
      break;
    }

    const translations =
      await translationService.translateBatch(batch, {
        sourceLanguage: "EN",
        targetLanguage: "KA",
      });

    const records = batch.map((name, index) => ({
      source: name,
      translated: translations[index],
    }));

    const affected = await prisma.$executeRaw`
      INSERT INTO public.food_translations (
        id,
        "foodId",
        language,
        name,
        aliases,
        source,
        status,
        "translatedAt"
      )
      SELECT
        gen_random_uuid(),
        f.id,
        'KA',
        mapping.translated,
        ARRAY[]::text[],
        'AUTOMATIC',
        'TRANSLATED',
        NOW()
      FROM jsonb_to_recordset(
        ${JSON.stringify(records)}::jsonb
      ) AS mapping(source text, translated text)
      JOIN public.food_translations en
        ON TRIM(en.name) = mapping.source
        AND en.language = 'EN'
      JOIN public.foods f
        ON f.id = en."foodId"
      WHERE f.source = 'USDA'
        AND f."dataType" = 'BRANDED'
        AND f."isActive" = TRUE
      ON CONFLICT ("foodId", language)
      DO NOTHING
    `;

    processed += batch.length;
    inserted += affected;
    characters += batchCharacters;

    console.log(
      `[Branded] Names: ${processed}/${names.length}` +
        ` | Products: ${inserted}` +
        ` | Characters: ${characters}/${options.maxCharacters}`,
    );
  }

  console.log("[Branded] Translation completed.");
  console.log(`[Branded] Unique names processed: ${processed}`);
  console.log(`[Branded] Products translated: ${inserted}`);
  console.log(`[Branded] Characters processed: ${characters}`);

  console.timeEnd("[Branded] Translation time");
}