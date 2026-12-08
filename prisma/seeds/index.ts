import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';

import { seedCategories } from './categories.seed';
import { seedMuscles } from './muscles.seed';
import { seedEquipment } from './equipment.seed';
import { seedExercises } from './exercises/exercises.seed';
import { seedNutrition } from './nutrition';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required.');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Database seeding started...');

  await seedCategories(prisma);
  await seedMuscles(prisma);
  await seedEquipment(prisma);
  await seedExercises(prisma);
  await seedNutrition(prisma);

  console.log('Database seeding completed.');
}

main()
  .catch((error) => {
    console.error('Database seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
