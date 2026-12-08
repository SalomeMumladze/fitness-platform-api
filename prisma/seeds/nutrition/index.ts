import type { PrismaClient } from '../../../src/generated/prisma/client';

import { seedFoodCategories } from './food-categories.seed';
import { seedNutrients } from './nutrients.seed';
import { seedAllergens } from './allergens.seed';
import { seedFoods } from './foods.seed';

export async function seedNutrition(prisma: PrismaClient) {
  console.log('Seeding nutrition data...');

  await seedFoodCategories(prisma);
  await seedNutrients(prisma);
  await seedAllergens(prisma);
  await seedFoods(prisma);

  console.log('Nutrition data seeded successfully.');
}
