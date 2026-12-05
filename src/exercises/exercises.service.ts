import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import { Language, Prisma } from '../generated/prisma/client';

import {
  GetExercisesQueryDto,
  ExerciseSort,
} from './dto/get-exercises-query.dto';

import type { ExerciseDetailsDto } from './dto/exercise-details.dto';

import {
  exerciseListSelect,
  mapExerciseListItem,
} from './mappers/exercise-list.mapper';

import {
  exerciseDetailsSelect,
  mapExerciseDetails,
} from './mappers/exercise-details.mapper';

@Injectable()
export class ExercisesService {
  constructor(private readonly prisma: PrismaService) {}

  // Return a paginated and filtered exercise list.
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

    const searchTerm = search?.trim();

    // Build database filters from query parameters.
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

    // Fetch localized exercises and their total count.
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

    const totalPages = Math.ceil(total / limit);

    // Return exercise items and pagination metadata.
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

  // Return complete details for a single exercise.
  async findOne(id: string, language: Language): Promise<ExerciseDetailsDto> {
    console.log('Exercise ID:', id);
    console.log('Language:', language);

    const exercise = await this.prisma.exercise.findFirst({
      where: {
        id,
        isActive: true,
        translations: {
          some: { language },
        },
      },
      select: exerciseDetailsSelect(language),
    });

    console.log('Exercise found:', Boolean(exercise));

    if (!exercise) {
      throw new NotFoundException('Exercise not found.');
    }

    return mapExerciseDetails(exercise);
  }
}
