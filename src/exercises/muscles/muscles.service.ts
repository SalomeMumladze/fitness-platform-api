import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { Language } from '../../generated/prisma/client';

@Injectable()
export class MusclesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(language: Language) {
    // Fetch muscles with translations for the requested language.
    const muscles = await this.prisma.muscle.findMany({
      select: {
        id: true,
        slug: true,
        imageUrl: true,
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

    // Flatten translations and exclude untranslated muscles.
    return muscles.flatMap(({ translations, ...muscle }) => {
      const translation = translations[0];

      return translation ? [{ ...muscle, ...translation }] : [];
    });
  }
}
