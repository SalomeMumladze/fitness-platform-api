import { Injectable, NotFoundException } from '@nestjs/common';

import { Language } from 'src/generated/prisma/client';

import { PrismaService } from 'src/prisma/prisma.service';
import { StorageService } from 'src/modules/storage/storage.service';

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
import { resolveExerciseMediaUrl } from './utils/resolve-exercise-media';

@Injectable()
export class ExercisesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  // Resolve private media after verifying exercise ownership.
  private async resolveMedia<
    T extends {
      url: string;
      thumbnailUrl: string | null;
    },
  >(
    exercise: {
      id: string;
      ownerId: string | null;
      media: T[];
    },
    userId: string,
  ): Promise<T[]> {
    const options = {
      storage: this.storage,
      exerciseId: exercise.id,
      ownerId: exercise.ownerId,
      userId,
    };

    const media = await Promise.all(
      exercise.media.map(async (item) => {
        const [url, thumbnailUrl] = await Promise.all([
          resolveExerciseMediaUrl(item.url, options),
          resolveExerciseMediaUrl(item.thumbnailUrl, options),
        ]);

        if (!url) return null;

        return {
          ...item,
          url,
          thumbnailUrl,
        };
      }),
    );

    return media.filter((item) => item !== null) as T[];
  }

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

    const items = await Promise.all(
      records.map(async ({ exercise }) => {
        const media = await this.resolveMedia(exercise, userId);

        return {
          ...mapExerciseListItem({
            ...exercise,
            media,
          }),

          isCustom: exercise.ownerId !== null,
        };
      }),
    );

    const totalPages = Math.ceil(total / limit);

    return {
      items,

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

  // Return localized details with authorized media URLs.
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

    const media = await this.resolveMedia(exercise, userId);

    return {
      ...mapExerciseDetails({
        ...exercise,
        media,
      }),

      isCustom: exercise.ownerId !== null,
    };
  }
}
