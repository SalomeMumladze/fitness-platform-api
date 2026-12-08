import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../prisma/prisma.service';

import { Language } from '../../../generated/prisma/client';

import type { FoodCategoryDto } from '../dto/food-list-item.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  // Return active and localized food categories.
  async findAll(language: Language): Promise<FoodCategoryDto[]> {
    const categories = await this.prisma.foodCategory.findMany({
      where: {
        isActive: true,

        translations: {
          some: { language },
        },
      },

      select: {
        id: true,
        slug: true,
        imageUrl: true,

        translations: {
          where: { language },
          select: {
            name: true,
            description: true,
          },
        },

        _count: {
          select: {
            foods: {
              where: {
                isActive: true,

                translations: {
                  some: { language },
                },
              },
            },
          },
        },
      },

      orderBy: [{ sortOrder: 'asc' }, { slug: 'asc' }],
    });

    return categories.flatMap(({ translations, _count, ...category }) => {
      const translation = translations[0];

      return translation
        ? [
            {
              ...category,
              ...translation,
              foodCount: _count.foods,
            },
          ]
        : [];
    });
  }
}
