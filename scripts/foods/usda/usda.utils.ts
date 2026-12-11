import { createReadStream } from 'node:fs';
import { access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parse } from 'csv-parse';

import {
  USDA_DATA_DIR,
  USDA_BATCH_SIZE,
  USDA_FOOD_TYPES,
} from './usda.constants';

import type { UsdaFile, UsdaFoodType } from './usda.types';

export async function* readCsv<T>(filename: UsdaFile): AsyncGenerator<T> {
  const filePath = resolve(USDA_DATA_DIR, filename);

  await access(filePath);

  const stream = createReadStream(filePath);

  const parser = parse({
    columns: true,
    bom: true,
    skip_empty_lines: true,
  });

  stream.on('error', (error) => {
    parser.destroy(error);
  });

  stream.pipe(parser);

  try {
    for await (const row of parser) {
      yield row as T;
    }
  } finally {
    stream.destroy();
    parser.destroy();
  }
}

export async function* readBatches<T>(
  rows: AsyncIterable<T>,
  size = USDA_BATCH_SIZE,
): AsyncGenerator<T[]> {
  if (!Number.isInteger(size) || size <= 0) {
    throw new Error('Invalid batch size.');
  }

  let batch: T[] = [];

  for await (const row of rows) {
    batch.push(row);

    if (batch.length >= size) {
      yield batch;
      batch = [];
    }
  }

  if (batch.length > 0) {
    yield batch;
  }
}

export function toNullableString(
  value: string | null | undefined,
): string | null {
  return value?.trim() || null;
}

export function toNullableNumber(
  value: string | null | undefined,
): number | null {
  const normalized = toNullableString(value);

  if (normalized === null) {
    return null;
  }

  const number = Number(normalized);

  return Number.isFinite(number) ? number : null;
}

export function isSupportedFoodType(value: string): value is UsdaFoodType {
  return USDA_FOOD_TYPES.some((type) => type === value);
}

export function logProgress(label: string, count: number): void {
  console.log(`[USDA] ${label}: ${count.toLocaleString('en-US')}`);
}
