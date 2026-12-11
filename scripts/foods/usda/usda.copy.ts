import { createReadStream } from 'node:fs';
import { access } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { resolve } from 'node:path';

import type { PoolClient } from 'pg';
import { from as copyFrom } from 'pg-copy-streams';

import { USDA_DATA_DIR, USDA_FILES } from './usda.constants';

const USDA_COPY_CONFIG = [
  {
    table: 'nutrients',
    file: USDA_FILES.NUTRIENTS,
  },
  {
    table: 'categories',
    file: USDA_FILES.CATEGORIES,
  },
  {
    table: 'measure_units',
    file: USDA_FILES.MEASURE_UNITS,
  },
  {
    table: 'survey_categories',
    file: USDA_FILES.SURVEY_CATEGORIES,
  },
  {
    table: 'survey_foods',
    file: USDA_FILES.SURVEY_FOODS,
  },
  {
    table: 'foods',
    file: USDA_FILES.FOODS,
  },
  {
    table: 'branded_foods',
    file: USDA_FILES.BRANDED_FOODS,
  },
  {
    table: 'servings',
    file: USDA_FILES.SERVINGS,
  },
  {
    table: 'food_nutrients',
    file: USDA_FILES.FOOD_NUTRIENTS,
  },
] as const;

type CopyConfig = (typeof USDA_COPY_CONFIG)[number];
type StagingTable = CopyConfig['table'];

interface ColumnRow {
  column_name: string;
}

interface CountRow {
  count: string;
}

function quoteIdentifier(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

async function getTableColumns(
  client: PoolClient,
  table: StagingTable,
): Promise<string> {
  const { rows } = await client.query<ColumnRow>(
    `
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'usda_staging'
        AND table_name = $1
      ORDER BY ordinal_position
    `,
    [table],
  );

  if (!rows.length) {
    throw new Error(`No columns found for staging table: ${table}`);
  }

  return rows.map(({ column_name }) => quoteIdentifier(column_name)).join(', ');
}

async function copyCsv(client: PoolClient, config: CopyConfig): Promise<void> {
  const { table, file } = config;

  const filePath = resolve(USDA_DATA_DIR, file);
  const tableName = `usda_staging.${quoteIdentifier(table)}`;
  const label = `[USDA] ${table}`;

  await access(filePath);

  console.log(`${label}: importing ${file}...`);
  console.time(label);

  try {
    const columns = await getTableColumns(client, table);

    const copyStream = client.query(
      copyFrom(`
        COPY ${tableName} (${columns})
        FROM STDIN
        WITH (
          FORMAT CSV,
          HEADER TRUE,
          ENCODING 'UTF8',
          NULL '',
          FORCE_NULL (${columns})
        )
      `),
    );

    await pipeline(createReadStream(filePath), copyStream);

    const { rows } = await client.query<CountRow>(`
      SELECT COUNT(*)::text AS count
      FROM ${tableName}
    `);

    const count = Number(rows[0].count);

    console.log(`${label}: ${count.toLocaleString('en-US')} rows imported.`);
  } finally {
    console.timeEnd(label);
  }
}

export async function copyUsdaFiles(client: PoolClient): Promise<void> {
  console.log('[USDA] Starting CSV import...');

  // Validate all source files before importing.
  for (const { file } of USDA_COPY_CONFIG) {
    await access(resolve(USDA_DATA_DIR, file));
  }

  // Import CSV files sequentially.
  for (const config of USDA_COPY_CONFIG) {
    await copyCsv(client, config);
  }

  console.log('[USDA] All CSV files imported successfully.');
}
