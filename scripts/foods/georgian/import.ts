import 'dotenv/config';

import {
  connectDatabase,
  disconnectDatabase,
  withTransaction,
} from '../usda/usda.database';

import { importGeorgianFoods } from './import-georgian';

const main = async (): Promise<void> => {
  console.time('Georgian foods import');

  try {
    await connectDatabase();

    await withTransaction(importGeorgianFoods);
  } catch (error) {
    console.error('Georgian foods import failed:', error);

    process.exitCode = 1;
  } finally {
    await disconnectDatabase();

    console.timeEnd('Georgian foods import');
  }
};

void main();