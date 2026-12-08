import { Prisma } from '../../../../generated/prisma/client';

// Allow access to public foods and the current user's private foods.
export const buildFoodAccess = (userId: string): Prisma.FoodWhereInput => ({
  OR: [{ ownerId: null }, { ownerId: userId }],
});
