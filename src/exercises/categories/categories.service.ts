import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Language } from '../../generated/prisma/client';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(language: Language) {
    const categories = await this.prisma.exerciseCategory.findMany({
      select: {
        id: true,
        slug: true,
        imageUrl: true,
        translations: {
          where: { language },
          select: {
            name: true,
            description: true,
          },
        },
      },
      orderBy: {
        slug: 'asc',
      },
    });

    return categories.flatMap(({ translations, ...category }) => {
      const translation = translations[0];

      return translation ? [{ ...category, ...translation }] : [];
    });
  }
}
