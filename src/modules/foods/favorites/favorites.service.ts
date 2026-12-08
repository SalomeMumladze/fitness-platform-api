import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../../prisma/prisma.service';
import { buildFoodAccess } from '../custom/utils/build-food-access';

@Injectable()
export class FavoritesService {
  constructor(private readonly prisma: PrismaService) {}

  // Return the current user's favorite food IDs.
  async findAll(userId: string) {
    const favorites = await this.prisma.favoriteFood.findMany({
      where: {
        userId,
        food: {
          isActive: true,
          ...buildFoodAccess(userId),
          category: { isActive: true },
        },
      },
      select: { foodId: true },
      orderBy: { createdAt: 'desc' },
    });

    return favorites.map(({ foodId }) => foodId);
  }

  // Add a food to favorites without creating duplicates.
  async add(userId: string, foodId: string) {
    const food = await this.prisma.food.findFirst({
      where: {
        id: foodId,
        isActive: true,
        ...buildFoodAccess(userId),
        category: { isActive: true },
      },
      select: { id: true },
    });

    if (!food) {
      throw new NotFoundException('Food not found.');
    }

    await this.prisma.favoriteFood.upsert({
      where: {
        userId_foodId: { userId, foodId },
      },
      create: { userId, foodId },
      update: {},
    });

    return {
      foodId,
      isFavorite: true,
    };
  }

  // Remove a food from favorites.
  async remove(userId: string, foodId: string) {
    await this.prisma.favoriteFood.deleteMany({
      where: { userId, foodId },
    });

    return {
      foodId,
      isFavorite: false,
    };
  }
}
