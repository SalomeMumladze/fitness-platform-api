import 'dotenv/config';
import { connectDatabase, disconnectDatabase, withTransaction } from '../usda/usda.database';
import { importLocalFoods } from './import-foods';
async function main() {
  try {
    await connectDatabase();
    await withTransaction(client => importLocalFoods(client, process.argv.includes('--dry-run')));
  } catch (error) { console.error(error); process.exitCode=1; }
  finally { await disconnectDatabase(); }
}
void main();
