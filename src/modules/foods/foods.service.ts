import { Injectable, NotFoundException } from '@nestjs/common';

import { Language } from '../../generated/prisma/client';

import { PrismaService } from '../../prisma/prisma.service';

import { GetFoodsQueryDto } from './dto/get-foods-query.dto';

import type { FoodDetailsDto } from './dto/food-details.dto';

import { foodListSelect, mapFoodListItem } from './mappers/food-list.mapper';

import {
  foodDetailsSelect,
  mapFoodDetails,
} from './mappers/food-details.mapper';

import { buildFoodFilters, buildFoodOrderBy } from './utils/build-food-filters';

@Injectable()
export class FoodsService {
  constructor(private readonly prisma: PrismaService) {}

  // Return filtered and paginated foods.
  async findAll(query: GetFoodsQueryDto) {
    const { language, page, limit } = query;

    const where = buildFoodFilters(query);
    const orderBy = buildFoodOrderBy(query);

    const skip = (page - 1) * limit;

    const [records, total] = await this.prisma.$transaction([
      this.prisma.food.findMany({
        where,
        select: foodListSelect(language),
        orderBy,
        skip,
        take: limit,
      }),

      this.prisma.food.count({
        where,
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      items: records.map(mapFoodListItem),

      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  // Return localized food details by UUID.
  async findOne(id: string, language: Language): Promise<FoodDetailsDto> {
    const food = await this.prisma.food.findFirst({
      where: {
        id,
        isActive: true,

        category: {
          isActive: true,
        },

        translations: {
          some: {
            language,
          },
        },
      },

      select: foodDetailsSelect(language),
    });

    if (!food) {
      throw new NotFoundException('Food not found.');
    }

    return mapFoodDetails(food);
  }
}
