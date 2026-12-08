import { Prisma } from '../../../generated/prisma/client';

import { FoodSort, GetFoodsQueryDto } from '../dto/get-foods-query.dto';

import { buildFoodAccess } from '../custom/utils/build-food-access';

// Build database filters from validated query parameters.
export const buildFoodFilters = (
  query: GetFoodsQueryDto,
  userId: string,
): Prisma.FoodWhereInput => {
  const {
    language,
    search,
    category,
    preparation,
    maxCalories,
    minProtein,
    maxCarbohydrates,
    maxFat,
    favoritesOnly,
    customOnly,
  } = query;

  const searchTerm = search?.trim();

  const filters: Prisma.FoodWhereInput[] = [
    buildFoodAccess(userId),

    {
      isActive: true,

      translations: {
        some: { language },
      },

      category: {
        isActive: true,
      },
    },
  ];

  // Search localized names, aliases, brands and barcodes.
  if (searchTerm) {
    filters.push({
      OR: [
        {
          translations: {
            some: {
              language,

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

  // Category filter.
  if (category && category !== 'ALL') {
    filters.push({
      category: {
        slug: category,
      },
    });
  }

  // Preparation filter.
  if (preparation) {
    filters.push({ preparation });
  }

  // Nutritional filters per 100 grams.
  if (maxCalories !== undefined) {
    filters.push({
      calories: { lte: maxCalories },
    });
  }

  if (minProtein !== undefined) {
    filters.push({
      protein: { gte: minProtein },
    });
  }

  if (maxCarbohydrates !== undefined) {
    filters.push({
      carbohydrates: { lte: maxCarbohydrates },
    });
  }

  if (maxFat !== undefined) {
    filters.push({
      fat: { lte: maxFat },
    });
  }

  // Filter foods by the current user's favorites.
  if (favoritesOnly === true) {
    filters.push({
      favorites: {
        some: { userId },
      },
    });
  }

  // Filter foods created by the current user.
  if (customOnly === true) {
    filters.push({
      ownerId: userId,
    });
  }

  return {
    AND: filters,
  };
};

// Build deterministic sorting and place unknown nutrients last.
export const buildFoodOrderBy = (
  query: GetFoodsQueryDto,
): Prisma.FoodOrderByWithRelationInput[] => {
  const { sortBy, sortOrder } = query;

  if (sortBy === FoodSort.CREATED_AT) {
    return [
      { createdAt: sortOrder },
      { id: 'asc' },
    ];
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