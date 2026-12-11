import type { PoolClient } from 'pg';

interface CategoryDefinition {
  slug: string;
  en: string;
  ka: string;
  icon: string;
}

export const FOOD_CATEGORIES: CategoryDefinition[] = [
  {
    slug: 'vegetables',
    en: 'Vegetables',
    ka: 'ბოსტნეული',
    icon: 'Carrot',
  },
  {
    slug: 'fruits',
    en: 'Fruits',
    ka: 'ხილი',
    icon: 'Apple',
  },
  {
    slug: 'meat',
    en: 'Meat',
    ka: 'ხორცი',
    icon: 'Beef',
  },
  {
    slug: 'poultry',
    en: 'Poultry',
    ka: 'ფრინველის ხორცი',
    icon: 'Drumstick',
  },
  {
    slug: 'seafood',
    en: 'Fish & Seafood',
    ka: 'თევზი და ზღვის პროდუქტები',
    icon: 'Fish',
  },
  {
    slug: 'dairy',
    en: 'Dairy',
    ka: 'რძის პროდუქტები',
    icon: 'Milk',
  },
  {
    slug: 'eggs',
    en: 'Eggs',
    ka: 'კვერცხი',
    icon: 'Egg',
  },
  {
    slug: 'grains',
    en: 'Grains & Cereals',
    ka: 'მარცვლეული',
    icon: 'Wheat',
  },
  {
    slug: 'legumes',
    en: 'Legumes',
    ka: 'პარკოსნები',
    icon: 'Bean',
  },
  {
    slug: 'nuts-seeds',
    en: 'Nuts & Seeds',
    ka: 'თხილეული და თესლეული',
    icon: 'Nut',
  },
  {
    slug: 'oils-fats',
    en: 'Oils & Fats',
    ka: 'ზეთები და ცხიმები',
    icon: 'Droplet',
  },
  {
    slug: 'bakery',
    en: 'Bread & Bakery',
    ka: 'პური და ცომეული',
    icon: 'Croissant',
  },
  {
    slug: 'desserts',
    en: 'Sweets & Desserts',
    ka: 'ტკბილეული',
    icon: 'CakeSlice',
  },
  {
    slug: 'beverages',
    en: 'Beverages',
    ka: 'სასმელები',
    icon: 'CupSoda',
  },
  {
    slug: 'spices',
    en: 'Herbs & Spices',
    ka: 'მწვანილი და სანელებლები',
    icon: 'Leaf',
  },
  {
    slug: 'prepared-foods',
    en: 'Prepared Foods',
    ka: 'მზა კერძები',
    icon: 'CookingPot',
  },
  {
    slug: 'georgian-cuisine',
    en: 'Georgian Cuisine',
    ka: 'ქართული კერძები',
    icon: 'Utensils',
  },
  {
    slug: 'baby-foods',
    en: 'Baby Foods',
    ka: 'ბავშვთა კვება',
    icon: 'Baby',
  },
  {
    slug: 'soups-sauces',
    en: 'Soups & Sauces',
    ka: 'სუპები და სოუსები',
    icon: 'Soup',
  },
  {
    slug: 'processed-meat',
    en: 'Processed Meat',
    ka: 'გადამუშავებული ხორცპროდუქტები',
    icon: 'Beef',
  },
  {
    slug: 'breakfast-cereals',
    en: 'Breakfast Cereals',
    ka: 'საუზმის მარცვლეული',
    icon: 'Wheat',
  },
  {
    slug: 'fast-food',
    en: 'Fast Food',
    ka: 'სწრაფი კვება',
    icon: 'Pizza',
  },
  {
    slug: 'snacks',
    en: 'Snacks',
    ka: 'წასახემსებელი',
    icon: 'Cookie',
  },
  {
    slug: 'restaurant-foods',
    en: 'Restaurant Foods',
    ka: 'რესტორნის კერძები',
    icon: 'UtensilsCrossed',
  },
  {
    slug: 'alcoholic-beverages',
    en: 'Alcoholic Beverages',
    ka: 'ალკოჰოლური სასმელები',
    icon: 'Wine',
  },
  {
    slug: 'uncategorized',
    en: 'Other Foods',
    ka: 'სხვა პროდუქტები',
    icon: 'Package',
  },
];

export const USDA_CATEGORY_MAP: Record<number, string> = {
  1: 'dairy',
  2: 'spices',
  3: 'baby-foods',
  4: 'oils-fats',
  5: 'poultry',
  6: 'soups-sauces',
  7: 'processed-meat',
  8: 'breakfast-cereals',
  9: 'fruits',
  10: 'meat',
  11: 'vegetables',
  12: 'nuts-seeds',
  13: 'meat',
  14: 'beverages',
  15: 'seafood',
  16: 'legumes',
  17: 'meat',
  18: 'bakery',
  19: 'desserts',
  20: 'grains',
  21: 'fast-food',
  22: 'prepared-foods',
  23: 'snacks',
  24: 'prepared-foods',
  25: 'restaurant-foods',
  26: 'uncategorized',
  27: 'uncategorized',
  28: 'alcoholic-beverages',
};

async function upsertCategoryTranslation(
  client: PoolClient,
  categoryId: string,
  language: 'EN' | 'KA',
  name: string,
): Promise<void> {
  await client.query(
    `
      INSERT INTO public.food_category_translations (
        id,
        "categoryId",
        language,
        name
      )
      VALUES (
        gen_random_uuid(),
        $1,
        $2::"Language",
        $3
      )
      ON CONFLICT ("categoryId", language)
      DO NOTHING
    `,
    [categoryId, language, name],
  );
}

export async function importCategories(client: PoolClient): Promise<void> {
  console.log('[USDA] Importing food categories...');
  console.time('[USDA] Categories import');

  try {
    const { rows: sourceCategories } = await client.query<{
      id: number;
      description: string;
    }>(`
      SELECT id, description
      FROM usda_staging.categories
      ORDER BY id
    `);

    if (!sourceCategories.length) {
      throw new Error('USDA staging categories table is empty.');
    }

    const { rows: existingCategories } = await client.query<{
      slug: string;
    }>(`
      SELECT slug FROM public.food_categories
    `);

    const existingSlugs = new Set(existingCategories.map(({ slug }) => slug));

    let created = 0;
    let updated = 0;

    for (const [index, category] of FOOD_CATEGORIES.entries()) {
      const { rows } = await client.query<{ id: string }>(
        `
          INSERT INTO public.food_categories AS existing (
            id,
            slug,
            icon,
            "sortOrder",
            "isActive",
            "createdAt",
            "updatedAt"
          )
          VALUES (
            gen_random_uuid(),
            $1,
            $2,
            $3,
            TRUE,
            NOW(),
            NOW()
          )
          ON CONFLICT (slug)
          DO UPDATE SET
            icon = COALESCE(existing.icon, EXCLUDED.icon),
            "updatedAt" = NOW()
          RETURNING id
        `,
        [category.slug, category.icon, index + 1],
      );

      const categoryId = rows[0].id;

      await upsertCategoryTranslation(client, categoryId, 'EN', category.en);

      await upsertCategoryTranslation(client, categoryId, 'KA', category.ka);

      if (existingSlugs.has(category.slug)) {
        updated++;
      } else {
        created++;
      }
    }

    const unmapped = sourceCategories.filter(
      ({ id }) => !USDA_CATEGORY_MAP[id],
    );

    if (unmapped.length) {
      console.warn('[USDA] Unmapped categories:', unmapped);
    }

    console.table({
      total: FOOD_CATEGORIES.length,
      created,
      updated,
      usdaCategories: sourceCategories.length,
      unmapped: unmapped.length,
    });

    console.log('[USDA] Food categories imported successfully.');
  } finally {
    console.timeEnd('[USDA] Categories import');
  }
}
