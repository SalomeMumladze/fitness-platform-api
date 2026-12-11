import type { PoolClient } from 'pg';

const EXISTING_NUTRIENT_MAP: Record<string, number> = {
  calcium: 1087,
  cholesterol: 1253,
  copper: 1098,
  iodine: 1100,
  iron: 1089,
  magnesium: 1090,
  manganese: 1101,
  'monounsaturated-fat': 1292,
  phosphorus: 1091,
  'polyunsaturated-fat': 1293,
  potassium: 1092,
  'saturated-fat': 1258,
  selenium: 1103,
  sodium: 1093,
  'trans-fat': 1257,
  'vitamin-a': 1106,
  'vitamin-b1': 1165,
  'vitamin-b12': 1178,
  'vitamin-b2': 1166,
  'vitamin-b3': 1167,
  'vitamin-b5': 1170,
  'vitamin-b6': 1175,
  'vitamin-b7': 1176,
  'vitamin-b9': 1177,
  'vitamin-c': 1162,
  'vitamin-d': 1114,
  'vitamin-e': 1109,
  'vitamin-k': 1185,
  zinc: 1095,
};

const CORE_NUTRIENT_CODES: Record<number, string> = {
  1008: 'energy',
  1062: 'energy-kj',
  2047: 'energy-atwater-general',
  2048: 'energy-atwater-specific',
  1003: 'protein',
  1004: 'fat',
  1005: 'carbohydrates',
  1079: 'fiber',
  2000: 'sugar',
  1051: 'water',
};

const UNIT_MAP: Record<string, string> = {
  G: 'G',
  MG: 'MG',
  UG: 'MCG',
  MCG: 'MCG',
  KCAL: 'KCAL',
  KJ: 'KJ',
  IU: 'IU',
  MCG_RE: 'MCG_RE',
  MG_ATE: 'MG_ATE',
  MG_GAE: 'MG_GAE',
  UMOL_TE: 'UMOL_TE',
  PH: 'PH',
  SP_GR: 'SP_GR',
};

const GEORGIAN_NAMES: Record<string, string> = {
  energy: 'ენერგეტიკული ღირებულება',
  'energy-kj': 'ენერგია (კილოჯოული)',
  'energy-atwater-general': 'ენერგია (Atwater-ის ზოგადი ფაქტორები)',
  'energy-atwater-specific': 'ენერგია (Atwater-ის სპეციფიკური ფაქტორები)',
  protein: 'ცილა',
  fat: 'ცხიმი',
  carbohydrates: 'ნახშირწყლები',
  fiber: 'საკვები ბოჭკო',
  sugar: 'შაქარი',
  water: 'წყალი',
  calcium: 'კალციუმი',
  cholesterol: 'ქოლესტერინი',
  copper: 'სპილენძი',
  iodine: 'იოდი',
  iron: 'რკინა',
  magnesium: 'მაგნიუმი',
  manganese: 'მანგანუმი',
  'monounsaturated-fat': 'მონოუჯერი ცხიმები',
  phosphorus: 'ფოსფორი',
  'polyunsaturated-fat': 'პოლიუჯერი ცხიმები',
  potassium: 'კალიუმი',
  'saturated-fat': 'ნაჯერი ცხიმები',
  selenium: 'სელენი',
  sodium: 'ნატრიუმი',
  'trans-fat': 'ტრანსცხიმები',
  'vitamin-a': 'ვიტამინი A',
  'vitamin-b1': 'ვიტამინი B1',
  'vitamin-b2': 'ვიტამინი B2',
  'vitamin-b3': 'ვიტამინი B3',
  'vitamin-b5': 'ვიტამინი B5',
  'vitamin-b6': 'ვიტამინი B6',
  'vitamin-b7': 'ვიტამინი B7',
  'vitamin-b9': 'ვიტამინი B9',
  'vitamin-b12': 'ვიტამინი B12',
  'vitamin-c': 'ვიტამინი C',
  'vitamin-d': 'ვიტამინი D',
  'vitamin-e': 'ვიტამინი E',
  'vitamin-k': 'ვიტამინი K',
  zinc: 'თუთია',
};

interface UsdaNutrientRow {
  id: number;
  name: string;
  unit_name: string;
  nutrient_nbr: string | null;
  rank: number | null;
}

interface ExistingNutrientRow {
  id: string;
  code: string;
  unit: string;
  usdaId: number | null;
}

const CODE_BY_USDA_ID = new Map<number, string>(
  Object.entries(EXISTING_NUTRIENT_MAP).map(([code, id]) => [id, code]),
);

function resolveUnit(unit: string): string {
  return UNIT_MAP[unit.trim().toUpperCase()] ?? 'OTHER';
}

function resolveCode(nutrient: UsdaNutrientRow): string {
  return (
    CODE_BY_USDA_ID.get(nutrient.id) ??
    CORE_NUTRIENT_CODES[nutrient.id] ??
    `usda-${nutrient.id}`
  );
}

function resolveGroup(nutrient: UsdaNutrientRow): string {
  const name = nutrient.name.toLowerCase();

  if ([1008, 1062, 2047, 2048].includes(nutrient.id)) {
    return 'ENERGY';
  }

  if ([1003, 1004, 1005, 1079, 2000].includes(nutrient.id)) {
    return 'MACRONUTRIENT';
  }

  if (
    /vitamin|thiamin|riboflavin|niacin|folate|folic acid|biotin|pantothenic|tocopherol|tocotrienol|retinol|choline/.test(
      name,
    )
  ) {
    return 'VITAMIN';
  }

  if (
    /^(calcium|iron|magnesium|phosphorus|potassium|sodium|zinc|copper|manganese|selenium|iodine|fluoride|chromium|molybdenum|chlorine|chloride)(,|$)/.test(
      name,
    )
  ) {
    return 'MINERAL';
  }

  if (
    /^(tryptophan|threonine|isoleucine|leucine|lysine|methionine|cystine|cysteine|phenylalanine|tyrosine|valine|arginine|histidine|alanine|aspartic acid|glutamic acid|glycine|proline|serine|hydroxyproline)$/.test(
      name,
    )
  ) {
    return 'AMINO_ACID';
  }

  if (/fatty acid|^sfa\b|^mufa\b|^pufa\b|^tfa\b|^\d+:\d+/.test(name)) {
    return 'FATTY_ACID';
  }

  if (
    /carbohydrate|sugar|starch|sucrose|glucose|fructose|lactose|maltose|galactose|fiber/.test(
      name,
    )
  ) {
    return 'CARBOHYDRATE';
  }

  return 'OTHER';
}

async function upsertTranslation(
  client: PoolClient,
  nutrientId: string,
  language: 'EN' | 'KA',
  name: string,
): Promise<void> {
  await client.query(
    `
      INSERT INTO public.nutrient_translations (
        id,
        "nutrientId",
        language,
        name
      )
      VALUES (
        gen_random_uuid(),
        $1,
        $2::"Language",
        $3
      )
      ON CONFLICT ("nutrientId", language)
      DO NOTHING
    `,
    [nutrientId, language, name],
  );
}

export async function importNutrients(client: PoolClient): Promise<void> {
  console.log('[USDA] Importing nutrients...');
  console.time('[USDA] Nutrients import');

  try {
    const { rows: nutrients } = await client.query<UsdaNutrientRow>(`
        SELECT id, name, unit_name, nutrient_nbr, rank
        FROM usda_staging.nutrients
        ORDER BY rank NULLS LAST, id
      `);

    if (!nutrients.length) {
      throw new Error('USDA staging nutrients table is empty.');
    }

    const { rows: existingNutrients } =
      await client.query<ExistingNutrientRow>(`
        SELECT id, code, unit, "usdaId"
        FROM public.nutrients
      `);

    const existingByCode = new Map(
      existingNutrients.map((nutrient) => [nutrient.code, nutrient]),
    );

    const existingByUsdaId = new Map(
      existingNutrients
        .filter((nutrient) => nutrient.usdaId !== null)
        .map((nutrient) => [nutrient.usdaId, nutrient]),
    );

    let created = 0;
    let updated = 0;

    for (const [index, nutrient] of nutrients.entries()) {
      const code = resolveCode(nutrient);
      const unit = resolveUnit(nutrient.unit_name);
      const group = resolveGroup(nutrient);

      const byUsdaId = existingByUsdaId.get(nutrient.id);
      const byCode = existingByCode.get(code);

      if (byUsdaId && byCode && byUsdaId.id !== byCode.id) {
        throw new Error(`Conflicting nutrient mapping: ${code}`);
      }

      const existing = byUsdaId ?? byCode;

      let nutrientId: string;

      if (existing) {
        if (existing.unit !== unit) {
          throw new Error(
            `Unit mismatch for ${code}: ${existing.unit} != ${unit}`,
          );
        }

        if (existing.usdaId !== null && existing.usdaId !== nutrient.id) {
          throw new Error(`USDA ID mismatch for ${code}`);
        }

        await client.query(
          `
            UPDATE public.nutrients
            SET
              "usdaId" = $1,
              "usdaNumber" = $2,
              "originalUnit" = $3
            WHERE id = $4
          `,
          [nutrient.id, nutrient.nutrient_nbr, nutrient.unit_name, existing.id],
        );

        nutrientId = existing.id;
        updated++;
      } else {
        const { rows } = await client.query<{ id: string }>(
          `
            INSERT INTO public.nutrients (
              id,
              code,
              "group",
              unit,
              "sortOrder",
              "usdaId",
              "usdaNumber",
              "originalUnit"
            )
            VALUES (
              gen_random_uuid(),
              $1,
              $2::"NutrientGroup",
              $3::"NutrientUnit",
              $4,
              $5,
              $6,
              $7
            )
            RETURNING id
          `,
          [
            code,
            group,
            unit,
            index + 1,
            nutrient.id,
            nutrient.nutrient_nbr,
            nutrient.unit_name,
          ],
        );

        nutrientId = rows[0].id;
        created++;
      }

      await upsertTranslation(client, nutrientId, 'EN', nutrient.name);

      const georgianName = GEORGIAN_NAMES[existing?.code ?? code];

      if (georgianName) {
        await upsertTranslation(client, nutrientId, 'KA', georgianName);
      }
    }

    console.table({
      total: nutrients.length,
      created,
      updated,
    });

    console.log('[USDA] Nutrients imported successfully.');
  } finally {
    console.timeEnd('[USDA] Nutrients import');
  }
}
