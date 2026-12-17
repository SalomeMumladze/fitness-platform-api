import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from 'src/prisma/prisma.service';
import { buildExerciseAccess } from '../utils/build-exercise-access';

@Injectable()
export class FavoriteExercisesService {
  constructor(private readonly prisma: PrismaService) {}

  // Return the current user's favorite exercise IDs.
  async findAll(userId: string): Promise<string[]> {
    const favorites = await this.prisma.favoriteExercise.findMany({
      where: {
        userId,
        exercise: {
          isActive: true,
          ...buildExerciseAccess(userId),
        },
      },
      select: {
        exerciseId: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return favorites.map(({ exerciseId }) => exerciseId);
  }

  // Add an accessible exercise to favorites.
  async add(userId: string, exerciseId: string) {
    const exercise = await this.prisma.exercise.findFirst({
      where: {
        id: exerciseId,
        isActive: true,
        ...buildExerciseAccess(userId),
      },
      select: {
        id: true,
      },
    });

    if (!exercise) {
      throw new NotFoundException('Exercise not found.');
    }

    await this.prisma.favoriteExercise.upsert({
      where: {
        userId_exerciseId: {
          userId,
          exerciseId,
        },
      },
      create: {
        userId,
        exerciseId,
      },
      update: {},
    });

    return {
      exerciseId,
      isFavorite: true,
    };
  }

  // Remove an exercise from the current user's favorites.
  async remove(userId: string, exerciseId: string) {
    await this.prisma.favoriteExercise.deleteMany({
      where: {
        userId,
        exerciseId,
      },
    });

    return {
      exerciseId,
      isFavorite: false,
    };
  }
}
