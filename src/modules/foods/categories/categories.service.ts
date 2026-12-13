import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../prisma/prisma.service';
import { Language } from '../../../generated/prisma/client';

import type { FoodCategoryDto } from '../dto/food-list-item.dto';

import { buildFoodAccess } from '../custom/utils/build-food-access';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    language: Language,
    userId: string,
  ): Promise<FoodCategoryDto[]> {
    const categories = await this.prisma.foodCategory.findMany({
      where: {
        isActive: true,
      },

      select: {
        id: true,
        slug: true,
        imageUrl: true,
        icon: true,

        translations: {
          where: {
            language: {
              in: [Language.KA, Language.EN],
            },
          },
          select: {
            language: true,
            name: true,
            description: true,
          },
        },

        _count: {
          select: {
            foods: {
              where: {
                isActive: true,
                ...buildFoodAccess(userId),
              },
            },
          },
        },
      },

      orderBy: [
        { sortOrder: 'asc' },
        { slug: 'asc' },
      ],
    });

    return categories.map(
      ({ translations, _count, ...category }) => {
        const translation =
          translations.find((item) => item.language === language) ??
          translations.find((item) => item.language === Language.EN) ??
          translations[0];

        return {
          ...category,
          name: translation?.name ?? category.slug,
          description: translation?.description ?? null,
          foodCount: _count.foods,
        };
      },
    );
  }
}