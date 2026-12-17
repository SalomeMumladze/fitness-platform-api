import { Injectable } from '@nestjs/common';

import { PrismaService } from 'src/prisma/prisma.service';
import { Language } from 'src/generated/prisma/client';

import { MUSCLE_GROUP_SLUGS } from '../constants/muscle.constants';
import { MuscleLevel } from './muscle-level';

@Injectable()
export class MusclesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(language: Language, level = MuscleLevel.ALL) {
    const muscles = await this.prisma.muscle.findMany({
      where:
        level === MuscleLevel.GROUP
          ? {
              parentId: null,
              slug: { in: MUSCLE_GROUP_SLUGS },
            }
          : level === MuscleLevel.ANATOMICAL
            ? {
                parentId: { not: null },
              }
            : {},

      select: {
        id: true,
        slug: true,
        imageUrl: true,
        parentId: true,

        parent: {
          select: {
            slug: true,
          },
        },

        translations: {
          where: { language },
          select: {
            name: true,
          },
        },
      },

      orderBy: {
        slug: 'asc',
      },
    });

    return muscles.map(({ translations, parent, ...muscle }) => ({
      ...muscle,

      name: translations[0]?.name ?? muscle.slug,

      level: parent ? MuscleLevel.ANATOMICAL : MuscleLevel.GROUP,

      parentSlug: parent?.slug ?? null,

      groupSlug: parent?.slug ?? muscle.slug,
    }));
  }

  async findHierarchy(language: Language) {
    const muscles = await this.findAll(language);

    const groupSlugs = new Set<string>(MUSCLE_GROUP_SLUGS);

    return muscles
      .filter(({ parentId, slug }) => parentId === null && groupSlugs.has(slug))
      .map((group) => ({
        ...group,

        children: muscles.filter(({ parentId }) => parentId === group.id),
      }));
  }
}
