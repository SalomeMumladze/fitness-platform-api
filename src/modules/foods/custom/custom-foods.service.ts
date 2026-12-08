import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { randomUUID } from 'node:crypto';

import { FoodSource, Language } from '../../../generated/prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

import { CreateCustomFoodDto } from './dto/create-custom-food.dto';
import { UpdateCustomFoodDto } from './dto/update-custom-food.dto';

@Injectable()
export class CustomFoodsService {
  constructor(private readonly prisma: PrismaService) {}

  // Validate that the selected category is available.
  private async validateCategory(categoryId: string) {
    const category = await this.prisma.foodCategory.findFirst({
      where: {
        id: categoryId,
        isActive: true,
      },
      select: { id: true },
    });

    if (!category) {
      throw new BadRequestException('Invalid food category.');
    }
  }

  // Ensure that the food belongs to the current user.
  private async findOwnedFood(userId: string, foodId: string) {
    const food = await this.prisma.food.findFirst({
      where: {
        id: foodId,
        ownerId: userId,
        source: FoodSource.CUSTOM,
        isActive: true,
      },
      include: {
        translations: true,
      },
    });

    if (!food) {
      throw new NotFoundException('Custom food not found.');
    }

    return food;
  }

  // Create a private food with localized records.
  async create(userId: string, dto: CreateCustomFoodDto) {
    await this.validateCategory(dto.categoryId);

    const name = dto.name.trim();

    if (!name) {
      throw new BadRequestException('Food name is required.');
    }

    const food = await this.prisma.food.create({
      data: {
        ownerId: userId,
        slug: `custom-${randomUUID()}`,

        categoryId: dto.categoryId,
        preparation: dto.preparation,

        brand: dto.brand?.trim() || null,
        barcode: dto.barcode?.trim() || null,

        calories: dto.calories,
        protein: dto.protein,
        carbohydrates: dto.carbohydrates,
        fat: dto.fat,
        fiber: dto.fiber,
        sugar: dto.sugar,

        source: FoodSource.CUSTOM,
        isVerified: false,

        translations: {
          create: Object.values(Language).map((language) => ({
            language,
            name,
            description: dto.description?.trim() || null,
          })),
        },

        servings: {
          create: {
            code: '100g',
            grams: 100,
            isDefault: true,

            translations: {
              create: [
                {
                  language: Language.EN,
                  name: '100 grams',
                },
                {
                  language: Language.KA,
                  name: '100 გრამი',
                },
              ],
            },
          },
        },
      },

      select: { id: true },
    });

    return food;
  }

  // Update a food owned by the current user.
  async update(userId: string, foodId: string, dto: UpdateCustomFoodDto) {
    const food = await this.findOwnedFood(userId, foodId);

    if (Object.values(dto).some((value) => value === null)) {
      throw new BadRequestException('Null values are not supported.');
    }

    const { name, description, categoryId, brand, barcode, ...nutrition } = dto;

    if (categoryId !== undefined) {
      await this.validateCategory(categoryId);
    }

    if (name !== undefined && !name.trim()) {
      throw new BadRequestException('Food name is required.');
    }

    return this.prisma.food.update({
      where: {
        id: food.id,
        ownerId: userId,
        isActive: true,
      },

      data: {
        ...nutrition,

        categoryId,

        brand: brand === undefined ? undefined : brand.trim() || null,

        barcode: barcode === undefined ? undefined : barcode.trim() || null,

        translations: {
          updateMany: {
            where: {},
            data: {
              name: name?.trim(),
              description:
                description === undefined
                  ? undefined
                  : description.trim() || null,
            },
          },
        },
      },

      select: { id: true },
    });
  }

  // Archive a custom food to preserve future diary history.
  async remove(userId: string, foodId: string) {
    await this.findOwnedFood(userId, foodId);

    await this.prisma.$transaction([
      this.prisma.food.update({
        where: {
          id: foodId,
          ownerId: userId,
        },
        data: { isActive: false },
      }),

      this.prisma.favoriteFood.deleteMany({
        where: { foodId, userId },
      }),
    ]);

    return { id: foodId };
  }
}
