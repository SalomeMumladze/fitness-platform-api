import { Injectable, NotFoundException } from '@nestjs/common';

import { Language } from 'src/generated/prisma/client';

import { PrismaService } from 'src/prisma/prisma.service';

import {
  ExerciseSort,
  GetExercisesQueryDto,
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

import { buildExerciseFilters } from './utils/build-exercise-filters';
import { buildExerciseAccess } from './utils/build-exercise-access';

@Injectable()
export class ExercisesService {
  constructor(private readonly prisma: PrismaService) {}

  // Return accessible, filtered and paginated exercises.
  async findAll(query: GetExercisesQueryDto, userId: string) {
    const { language, sort, page, limit } = query;

    const where = buildExerciseFilters(query, userId);

    const skip = (page - 1) * limit;

    const [records, total] = await this.prisma.$transaction([
      this.prisma.exerciseTranslation.findMany({
        where: {
          language,
          exercise: where,
        },

        select: {
          exercise: {
            select: {
              ...exerciseListSelect(language),
              ownerId: true,
            },
          },
        },

        orderBy: [
          {
            name: sort === ExerciseSort.NAME_DESC ? 'desc' : 'asc',
          },
          {
            exerciseId: 'asc',
          },
        ],

        skip,
        take: limit,
      }),

      this.prisma.exercise.count({
        where,
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      items: records.map(({ exercise }) => ({
        ...mapExerciseListItem(exercise),
        isCustom: exercise.ownerId !== null,
      })),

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

  // Return localized details for an accessible exercise.
  async findOne(
    id: string,
    language: Language,
    userId: string,
  ): Promise<ExerciseDetailsDto & { isCustom: boolean }> {
    const exercise = await this.prisma.exercise.findFirst({
      where: {
        id,
        isActive: true,

        ...buildExerciseAccess(userId),

        translations: {
          some: {
            language,
          },
        },
      },

      select: {
        ...exerciseDetailsSelect(language),
        ownerId: true,
      },
    });

    if (!exercise) {
      throw new NotFoundException('Exercise not found.');
    }

    return {
      ...mapExerciseDetails(exercise),
      isCustom: exercise.ownerId !== null,
    };
  }
}
