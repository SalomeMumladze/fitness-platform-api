import 'dotenv/config';
import { connectDatabase, disconnectDatabase, withTransaction } from '../usda/usda.database';
import { importGeorgianFoods } from './import-georgian';
async function main(){try{await connectDatabase();await withTransaction(client=>importGeorgianFoods(client,process.argv.includes('--dry-run')));}catch(error){console.error(error);process.exitCode=1;}finally{await disconnectDatabase();}}
void main();
