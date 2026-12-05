import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';

import {
  GetExercisesQueryDto,
  ExerciseSort,
} from './dto/get-exercises-query.dto';

import {
  exerciseListSelect,
  mapExerciseListItem,
} from './mappers/exercise-list.mapper';

@Injectable()
export class ExercisesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: GetExercisesQueryDto) {
    const {
      language,
      search,
      category,
      muscle,
      equipment,
      difficulty,
      sort,
      page,
      limit,
    } = query;

    // Normalize the search term.
    const searchTerm = search?.trim();

    // Build dynamic database filters.
    const where: Prisma.ExerciseWhereInput = {
      isActive: true,

      translations: {
        some: {
          language,
          ...(searchTerm && {
            name: {
              contains: searchTerm,
              mode: 'insensitive',
            },
          }),
        },
      },

      ...(category &&
        category !== 'ALL' && {
          category: { slug: category },
        }),

      ...(muscle &&
        muscle !== 'ALL' && {
          muscles: {
            some: {
              muscle: { slug: muscle },
            },
          },
        }),

      ...(equipment &&
        equipment !== 'ALL' && {
          equipment:
            equipment === 'BODYWEIGHT'
              ? { none: {} }
              : {
                  some: {
                    equipment: { slug: equipment },
                  },
                },
        }),

      ...(difficulty && { difficulty }),
    };

    // Query translations to sort by the localized exercise name.
    const [records, total] = await this.prisma.$transaction([
      this.prisma.exerciseTranslation.findMany({
        where: {
          language,
          exercise: where,
        },

        select: {
          exercise: {
            select: exerciseListSelect(language),
          },
        },

        orderBy: [
          {
            name: sort === ExerciseSort.NAME_DESC ? 'desc' : 'asc',
          },
          { exerciseId: 'asc' },
        ],

        skip: (page - 1) * limit,
        take: limit,
      }),

      this.prisma.exercise.count({ where }),
    ]);

    // Calculate pagination metadata.
    const totalPages = Math.ceil(total / limit);

    // Return normalized exercise items and pagination metadata.
    return {
      items: records.map(({ exercise }) => mapExerciseListItem(exercise)),

      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }
}
