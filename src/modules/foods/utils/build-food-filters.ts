import { BadRequestException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';

import { FoodSort, GetFoodsQueryDto } from '../dto/get-foods-query.dto';

import { buildFoodAccess } from '../custom/utils/build-food-access';

const NUTRITION_RANGES = [
  ['calories', 'minCalories', 'maxCalories'],
  ['protein', 'minProtein', 'maxProtein'],
  ['carbohydrates', 'minCarbohydrates', 'maxCarbohydrates'],
  ['fat', 'minFat', 'maxFat'],
  ['fiber', 'minFiber', 'maxFiber'],
  ['sugar', 'minSugar', 'maxSugar'],
] as const;

export const buildFoodFilters = (
  query: GetFoodsQueryDto,
  userId: string,
): Prisma.FoodWhereInput => {
  const {
    search,
    category,
    preparation,
    source,
    dataType,
    favoritesOnly,
    customOnly,
    verifiedOnly,
  } = query;

  const filters: Prisma.FoodWhereInput[] = [
    buildFoodAccess(userId),
    {
      isActive: true,
      category: { isActive: true },
    },
  ];

  const searchTerm = search?.trim();

  if (searchTerm) {
    filters.push({
      OR: [
        {
          translations: {
            some: {
              OR: [
                {
                  name: {
                    contains: searchTerm,
                    mode: 'insensitive',
                  },
                },
                {
                  aliases: {
                    has: searchTerm.toLowerCase(),
                  },
                },
              ],
            },
          },
        },
        {
          brand: {
            contains: searchTerm,
            mode: 'insensitive',
          },
        },
        {
          barcode: searchTerm,
        },
      ],
    });
  }

  if (category && category !== 'ALL') {
    filters.push({
      category: { slug: category },
    });
  }

  if (source) filters.push({ source });
  if (dataType) filters.push({ dataType });
  if (preparation) filters.push({ preparation });

  for (const [field, minKey, maxKey] of NUTRITION_RANGES) {
    const min = query[minKey];
    const max = query[maxKey];

    if (min === undefined && max === undefined) continue;

    if (min !== undefined && max !== undefined && min > max) {
      throw new BadRequestException(
        `Minimum ${field} cannot exceed maximum ${field}.`,
      );
    }

    filters.push({
      [field]: {
        ...(min !== undefined && { gte: min }),
        ...(max !== undefined && { lte: max }),
      },
    });
  }

  if (favoritesOnly) {
    filters.push({
      favorites: {
        some: { userId },
      },
    });
  }

  if (customOnly) {
    filters.push({ ownerId: userId });
  }

  if (verifiedOnly) {
    filters.push({ isVerified: true });
  }

  return { AND: filters };
};

export const buildFoodOrderBy = (
  query: GetFoodsQueryDto,
): Prisma.FoodOrderByWithRelationInput[] => {
  const { sortBy, sortOrder } = query;

  if (sortBy === FoodSort.CREATED_AT) {
    return [{ createdAt: sortOrder }, { id: 'asc' }];
  }

  return [
    {
      [sortBy]: {
        sort: sortOrder,
        nulls: 'last',
      },
    },
    { id: 'asc' },
  ];
};
