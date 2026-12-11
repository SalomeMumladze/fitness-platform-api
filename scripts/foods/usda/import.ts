import {
  connectDatabase,
  disconnectDatabase,
  withTransaction,
} from './usda.database';

import { normalizeCategories } from './normalize-categories';

async function main(): Promise<void> {
  console.time('[USDA] Execution time');

  try {
    await connectDatabase();

    await withTransaction(normalizeCategories);

    console.log('[USDA] Import completed successfully.');
  } catch (error) {
    console.error('[USDA] Import failed:', error);

    process.exitCode = 1;
  } finally {
    await disconnectDatabase();

    console.timeEnd('[USDA] Execution time');
  }
}

void main();
