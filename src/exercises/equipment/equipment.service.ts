import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Language } from '../../generated/prisma/client';

@Injectable()
export class EquipmentService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(language: Language) {
    const equipment = await this.prisma.equipment.findMany({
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

    return equipment.flatMap(({ translations, ...item }) => {
      const translation = translations[0];

      return translation ? [{ ...item, ...translation }] : [];
    });
  }
}
