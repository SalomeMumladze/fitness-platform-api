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

@Injectable()
export class ExercisesService {
  constructor(private readonly prisma: PrismaService) {}

  // Return filtered and paginated exercises.
  async findAll(query: GetExercisesQueryDto) {
    const { language, sort, page, limit } = query;

    const where = buildExerciseFilters(query);

    const skip = (page - 1) * limit;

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

  // Return localized exercise details.
  async findOne(id: string, language: Language): Promise<ExerciseDetailsDto> {
    const exercise = await this.prisma.exercise.findFirst({
      where: {
        id,
        isActive: true,
        translations: {
          some: {
            language,
          },
        },
      },

      select: exerciseDetailsSelect(language),
    });

    if (!exercise) {
      throw new NotFoundException('Exercise not found.');
    }

    return mapExerciseDetails(exercise);
  }
}
