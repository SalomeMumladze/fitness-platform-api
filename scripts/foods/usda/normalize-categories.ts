import type { PoolClient } from "pg";

const SURVEY_CATEGORY_GROUPS: Record<string, number[]> = {
  dairy: [
    1002, 1004, 1006, 1008,
    1202, 1204, 1206, 1208,
    1402, 1602, 1604, 1820, 1822,
    1902, 1904, 8006, 8008,
  ],

  meat: [2002, 2004, 2006, 2008, 2010],

  poultry: [2202, 2204, 2206],

  seafood: [2402, 2404],

  eggs: [2502],

  "processed-meat": [2602, 2604, 2606, 2608],

  legumes: [2802, 2806],

  "nuts-seeds": [2804],

  "prepared-foods": [
    3002, 3004, 3006,
    3102, 3104,
    3202, 3204, 3206, 3208,
    3402, 3404, 3406,
    3502, 3504, 3506,
    3706, 3720, 3722,
    3730, 3740, 3742, 3744,
  ],

  "fast-food": [3602, 3702, 3703, 3704],

  "soups-sauces": [
    3804, 3806, 3808,
    8010, 8012,
    8402, 8404, 8406, 8410, 8412,
  ],

  grains: [4002, 4004],

  bakery: [4202, 4204, 4206, 4208, 4402, 4404],

  "breakfast-cereals": [4602, 4604, 4802, 4804],

  snacks: [
    5002, 5004, 5006, 5008,
    5202, 5204, 5402, 5404,
  ],

  desserts: [
    5502, 5504, 5506,
    5702, 5704,
    5802, 5804, 5806,
    8802, 8804, 8806,
  ],

  fruits: [
    6002, 6004, 6006, 6008, 6009,
    6011, 6012, 6014, 6016, 6018,
    6020, 6022, 6024,
  ],

  vegetables: [
    6402, 6404, 6406, 6407, 6409,
    6410, 6411, 6412, 6413, 6414,
    6416, 6418, 6420, 6430, 6432,
    6489, 6802, 6804, 6806, 8408,
  ],

  beverages: [
    7002, 7004, 7006, 7008,
    7102, 7104, 7106,
    7202, 7204, 7206, 7208, 7220,
    7302, 7304,
    7702, 7704, 7802, 7804,
  ],

  "alcoholic-beverages": [7502, 7504, 7506],

  "oils-fats": [8002, 8004],

  "baby-foods": [
    9002, 9004, 9006, 9007,
    9008, 9010, 9012,
    9202, 9204, 9402, 9404, 9602,
  ],

  uncategorized: [9802, 9999],
};

const NON_FOOD_CATEGORIES = new Set([
  "gardening",
  "home decoration & supplies",
  "kitchen supplies",
  "oral hygiene products",
  "skin care preparations",
  "other pet food",
  "media",
]);

const BRANDED_RULES: [string, RegExp][] = [
  [
    "baby-foods",
    /baby\/infant|infant formula/,
  ],
  [
    "uncategorized",
    /supplement|vitamins|^minerals$|weight control|health care|natural remedies|tobacco/,
  ],
  [
    "beverages",
    /non alcoholic|juice|coffee|tea\b|drinks?|water|soda/,
  ],
  [
    "alcoholic-beverages",
    /^alcohol|^beer$|^wine$|^liquor$/,
  ],
  [
    "desserts",
    /ice cream|ice-cream|dessert|chocolate|candy|confection|cake|cookie|pudding|custard|sweet|sugar|honey|syrup|jam, jelly/,
  ],
  [
    "processed-meat",
    /sausage|bacon|salami|pepperoni|hotdog|cold cuts|cold meats|cured meat/,
  ],
  [
    "soups-sauces",
    /soup|sauce|condiment|gravy|dressing|mayonnaise|dips?|salsa|marinade/,
  ],
  [
    "prepared-foods",
    /meals?|dinners?|entrees|sandwich|wraps?|sushi|stew|prepared sides|prepared subs|appetizers|stir-fry/,
  ],
  [
    "fast-food",
    /^pizza$|burgers|french fries/,
  ],
  [
    "snacks",
    /snacks?|chips|crisps|pretzel|popcorn|crackers?|doodles|puffs|muesli bars|granola bars/,
  ],
  [
    "breakfast-cereals",
    /breakfast cereal|^cereal$|^cereal products|^cereals products/,
  ],
  [
    "oils-fats",
    /butter\/butter|^butter &|margarine|oils?|^fats edible/,
  ],
  [
    "nuts-seeds",
    /nuts\/seeds|nut & seed|^nuts|^seeds/,
  ],
  [
    "eggs",
    /^eggs?\b/,
  ],
  [
    "dairy",
    /cheese|yogurt|yoghurt|milk|^cream|^dairy/,
  ],
  [
    "seafood",
    /fish|seafood|shellfish|mussels|tuna|aquatic invertebrates/,
  ],
  [
    "poultry",
    /chicken|turkey|poultry/,
  ],
  [
    "legumes",
    /beans|chickpeas|lentils|tofu|meat substitutes/,
  ],
  [
    "meat",
    /beef|pork|^fresh meat$|^frozen meat$|^other meats$|^canned meat$/,
  ],
  [
    "bakery",
    /bread|buns|croissant|pastr|baking|biscuits|dough|waffles|pancakes|taco shells/,
  ],
  [
    "grains",
    /grains?|flour|pasta|noodles|^rice|cereal/,
  ],
  [
    "spices",
    /herbs?|spices?|seasoning|extracts\/salt/,
  ],
  [
    "vegetables",
    /vegetables?|veges|potato|tomatoes|peppers|pickles|olives/,
  ],
  [
    "fruits",
    /fruits?|berries/,
  ],
];

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function resolveBrandedCategory(name: string): string {
  const normalized = normalizeName(name);

  // Mixed or ambiguous categories require manual review.
  if (
    normalized.startsWith("includes ") ||
    /fruit and vegetables|fruit & vegetables|fruits, vegetables|fruits\/vegetables|fresh meat, poultry and seafood|canned fish and meat|fruit\/nuts\/seeds/.test(
      normalized,
    )
  ) {
    return "uncategorized";
  }

  for (const [slug, pattern] of BRANDED_RULES) {
    if (pattern.test(normalized)) {
      return slug;
    }
  }

  return "uncategorized";
}

export async function normalizeCategories(
  client: PoolClient,
): Promise<void> {
  console.log("[USDA] Normalizing food categories...");
  console.time("[USDA] Category normalization");

  try {
    const surveyMapping = Object.fromEntries(
      Object.entries(SURVEY_CATEGORY_GROUPS).flatMap(
        ([slug, codes]) =>
          codes.map((code) => [String(code), slug]),
      ),
    );

    const survey = await client.query(
      `
        WITH mapping AS (
          SELECT key AS code, value AS slug
          FROM jsonb_each_text($1::jsonb)
        )
        UPDATE public.foods food
        SET
          "categoryId" = category.id,
          "updatedAt" = NOW()
        FROM usda_staging.survey_foods source
        JOIN mapping
          ON mapping.code = source.wweia_category_code
        JOIN public.food_categories category
          ON category.slug = mapping.slug
        WHERE food.source = 'USDA'
          AND food."dataType" = 'SURVEY'
          AND food."externalId" = source.fdc_id::text
          AND food."categoryId" IS DISTINCT FROM category.id
      `,
      [JSON.stringify(surveyMapping)],
    );

    console.log(
      `[USDA] Survey foods updated: ${survey.rowCount}`,
    );

    const { rows: brandedCategories } =
      await client.query<{ category: string }>(`
        SELECT DISTINCT branded_food_category AS category
        FROM usda_staging.branded_foods
        WHERE branded_food_category IS NOT NULL
          AND TRIM(branded_food_category) <> ''
      `);

    const brandedMapping = brandedCategories.map(
      ({ category }) => ({
        name: category,
        slug: resolveBrandedCategory(category),
        nonFood: NON_FOOD_CATEGORIES.has(
          normalizeName(category),
        ),
      }),
    );

    await client.query(`
      CREATE TEMP TABLE branded_category_mapping (
        name TEXT PRIMARY KEY,
        slug TEXT NOT NULL,
        non_food BOOLEAN NOT NULL
      ) ON COMMIT DROP
    `);

    await client.query(
      `
        INSERT INTO branded_category_mapping (
          name,
          slug,
          non_food
        )
        SELECT
          item.name,
          item.slug,
          item."nonFood"
        FROM jsonb_to_recordset($1::jsonb)
          AS item(
            name TEXT,
            slug TEXT,
            "nonFood" BOOLEAN
          )
      `,
      [JSON.stringify(brandedMapping)],
    );

    const branded = await client.query(`
      WITH source AS MATERIALIZED (
        SELECT DISTINCT ON (fdc_id)
          fdc_id,
          branded_food_category
        FROM usda_staging.branded_foods
        ORDER BY
          fdc_id,
          modified_date DESC NULLS LAST,
          available_date DESC NULLS LAST,
          branded_food_category NULLS LAST
      )
      UPDATE public.foods food
      SET
        "categoryId" = category.id,
        "isActive" = CASE
          WHEN mapping.non_food THEN FALSE
          ELSE food."isActive"
        END,
        "updatedAt" = NOW()
      FROM source
      JOIN branded_category_mapping mapping
        ON mapping.name = source.branded_food_category
      JOIN public.food_categories category
        ON category.slug = mapping.slug
      WHERE food.source = 'USDA'
        AND food."dataType" = 'BRANDED'
        AND food."externalId" = source.fdc_id::text
        AND (
          food."categoryId" IS DISTINCT FROM category.id
          OR (
            mapping.non_food
            AND food."isActive" = TRUE
          )
        )
    `);

    console.log(
      `[USDA] Branded foods updated: ${branded.rowCount}`,
    );

    const eggs = await client.query(`
      UPDATE public.foods food
      SET
        "categoryId" = eggs.id,
        "updatedAt" = NOW()
      FROM public.food_translations translation,
           public.food_categories eggs,
           public.food_categories dairy
      WHERE food.source = 'USDA'
        AND food."dataType" IN ('FOUNDATION', 'SR_LEGACY')
        AND translation."foodId" = food.id
        AND translation.language = 'EN'
        AND translation.name ~* '^eggs?[, ]'
        AND eggs.slug = 'eggs'
        AND dairy.slug = 'dairy'
        AND food."categoryId" = dairy.id
    `);

    console.log(
      `[USDA] Egg products updated: ${eggs.rowCount}`,
    );

    const { rows: distribution } = await client.query(`
      SELECT
        category.slug,
        COUNT(*)::int AS total
      FROM public.foods food
      JOIN public.food_categories category
        ON category.id = food."categoryId"
      WHERE food.source = 'USDA'
        AND food."isActive" = TRUE
      GROUP BY category.slug
      ORDER BY total DESC
    `);

    console.table(distribution);

    console.log(
      "[USDA] Category normalization completed.",
    );
  } finally {
    console.timeEnd("[USDA] Category normalization");
  }
}
