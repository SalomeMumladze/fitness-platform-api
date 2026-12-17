import { Injectable, NotFoundException } from '@nestjs/common';

import { Language, type Prisma } from 'src/generated/prisma/client';

import { PrismaService } from 'src/prisma/prisma.service';
import { StorageService } from 'src/modules/storage/storage.service';

import {
  ExerciseSort,
  GetExercisesQueryDto,
} from './dto/get-exercises-query.dto';

import type { ExerciseDetailsDto } from './dto/exercise-details.dto';

import { ExerciseVisibility } from './types/exercise-management.types';

import type { ExerciseActor } from './types/exercise-management.types';

import {
  exerciseListSelect,
  mapExerciseListItem,
} from './mappers/exercise-list.mapper';

import {
  exerciseDetailsSelect,
  mapExerciseDetails,
} from './mappers/exercise-details.mapper';

import { normalizeMuscleFilterSlugs } from './constants/muscle.constants';

import { buildExerciseFilters } from './utils/build-exercise-filters';
import { buildExerciseVisibility } from './utils/build-exercise-visibility';
import { resolveExerciseMediaUrl } from './utils/resolve-exercise-media';

type MuscleMatch = 'EXACT' | 'RELATED' | null;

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

  // Broaden the muscle filter only if no precise assignment matches.
  private async resolveFilters(
    query: GetExercisesQueryDto,
    actor: ExerciseActor,
  ): Promise<{
    where: Prisma.ExerciseWhereInput;
    muscleMatch: MuscleMatch;
  }> {
    const where = buildExerciseFilters(query, actor);

    const muscles = normalizeMuscleFilterSlugs(query.muscle ?? []);

    if (!muscles.length) {
      return { where, muscleMatch: null };
    }

    const exactMatch = await this.prisma.exercise.findFirst({
      where,
      select: { id: true },
    });

    if (exactMatch) {
      return { where, muscleMatch: 'EXACT' };
    }

    const anatomicalMuscles = await this.prisma.muscle.findMany({
      where: {
        slug: { in: muscles },
        parentId: { not: null },
      },
      select: {
        parent: {
          select: { slug: true },
        },
      },
    });

    const parentSlugs = [
      ...new Set(
        anatomicalMuscles.flatMap(({ parent }) =>
          parent ? [parent.slug] : [],
        ),
      ),
    ];

    if (!parentSlugs.length) {
      return { where, muscleMatch: 'EXACT' };
    }

    // Match direct group assignments, not a different anatomical child.
    return {
      muscleMatch: 'RELATED',

      where: {
        AND: [
          buildExerciseFilters(
            {
              ...query,
              muscle: undefined,
              muscleRole: undefined,
            },
            actor,
          ),

          {
            muscles: {
              some: {
                muscle: {
                  slug: {
                    in: parentSlugs,
                  },
                },

                ...(query.muscleRole && {
                  role: query.muscleRole,
                }),
              },
            },
          },
        ],
      },
    };
  }

  // Return accessible, filtered and paginated exercises.
  async findAll(query: GetExercisesQueryDto, actor: ExerciseActor) {
    const { language, sort, page, limit } = query;

    const { where, muscleMatch } = await this.resolveFilters(query, actor);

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

    const items = await Promise.all(
      records.map(async ({ exercise }) => {
        const media = await this.resolveMedia(exercise, actor.id);

        return mapExerciseListItem({
          ...exercise,
          media,
        });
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
        muscleMatch,
      },
    };
  }

  // Return active or manageable hidden exercise details.
  async findOne(
    id: string,
    language: Language,
    actor: ExerciseActor,
  ): Promise<ExerciseDetailsDto> {
    const exercise = await this.prisma.exercise.findFirst({
      where: {
        id,

        AND: [
          buildExerciseVisibility({
            actor,
            visibility: ExerciseVisibility.ALL,
          }),
        ],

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

    const media = await this.resolveMedia(exercise, actor.id);

    return mapExerciseDetails({
      ...exercise,
      media,
    });
  }
}
