import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { randomUUID } from 'node:crypto';

import {
  Language,
  ExerciseMuscleRole,
  Prisma,
} from 'src/generated/prisma/client';

import { PrismaService } from 'src/prisma/prisma.service';

import { CreateCustomExerciseDto } from './create-custom-exercise.dto';
import { UpdateCustomExerciseDto } from './update-custom-exercise.dto';

@Injectable()
export class CustomExercisesService {
  constructor(private readonly prisma: PrismaService) {}

  // Return an active exercise owned by the current user.
  private async findOwnedExercise(userId: string, exerciseId: string) {
    const exercise = await this.prisma.exercise.findFirst({
      where: {
        id: exerciseId,
        ownerId: userId,
        isActive: true,
      },
      include: {
        muscles: true,
      },
    });

    if (!exercise) {
      throw new NotFoundException('Exercise not found.');
    }

    return exercise;
  }

  // Validate exercise category.
  private async validateCategory(categoryId: string) {
    const category = await this.prisma.exerciseCategory.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });

    if (!category) {
      throw new BadRequestException('Invalid exercise category.');
    }
  }

  // Validate muscle references and prevent overlapping roles.
  private async validateMuscles(primaryIds: string[], secondaryIds: string[]) {
    if (!primaryIds.length) {
      throw new BadRequestException('At least one primary muscle is required.');
    }

    const ids = [...primaryIds, ...secondaryIds];

    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('Muscles cannot have multiple roles.');
    }

    const count = await this.prisma.muscle.count({
      where: {
        id: { in: ids },
      },
    });

    if (count !== ids.length) {
      throw new BadRequestException('Invalid muscle selection.');
    }
  }

  // Validate equipment references.
  private async validateEquipment(ids: string[]) {
    if (!ids.length) return;

    const count = await this.prisma.equipment.count({
      where: {
        id: { in: ids },
      },
    });

    if (count !== ids.length) {
      throw new BadRequestException('Invalid equipment selection.');
    }
  }

  // Build exercise-muscle relations.
  private buildMuscles(primaryIds: string[], secondaryIds: string[]) {
    return [
      ...primaryIds.map((muscleId) => ({
        muscleId,
        role: ExerciseMuscleRole.PRIMARY,
      })),
      ...secondaryIds.map((muscleId) => ({
        muscleId,
        role: ExerciseMuscleRole.SECONDARY,
      })),
    ];
  }

  // Create a private exercise.
  async create(userId: string, dto: CreateCustomExerciseDto) {
    const {
      name,
      description,
      categoryId,
      difficulty,
      mechanic,
      force,
      locations,
      primaryMuscleIds,
      secondaryMuscleIds = [],
      equipmentIds = [],
      instructions = [],
      tips = [],
      commonMistakes = [],
      safetyNotes = [],
    } = dto;

    if (!name.trim()) {
      throw new BadRequestException('Exercise name is required.');
    }

    await Promise.all([
      this.validateCategory(categoryId),
      this.validateMuscles(primaryMuscleIds, secondaryMuscleIds),
      this.validateEquipment(equipmentIds),
    ]);

    return this.prisma.exercise.create({
      data: {
        ownerId: userId,
        slug: `custom-${randomUUID()}`,
        source: 'CUSTOM',
        categoryId,
        difficulty,
        mechanic,
        force,
        locations,
        isActive: true,

        translations: {
          create: Object.values(Language).map((language) => ({
            language,
            name: name.trim(),
            description: description.trim(),
            instructions,
            tips,
            commonMistakes,
            safetyNotes,
          })),
        },

        muscles: {
          create: this.buildMuscles(primaryMuscleIds, secondaryMuscleIds),
        },

        equipment: {
          create: equipmentIds.map((equipmentId) => ({
            equipmentId,
          })),
        },
      },

      select: {
        id: true,
      },
    });
  }

  // Update an exercise owned by the current user.
  async update(
    userId: string,
    exerciseId: string,
    dto: UpdateCustomExerciseDto,
  ) {
    const exercise = await this.findOwnedExercise(userId, exerciseId);

    if (Object.values(dto).some((value) => value === null)) {
      throw new BadRequestException('Null values are not supported.');
    }

    const {
      name,
      description,
      instructions,
      tips,
      commonMistakes,
      safetyNotes,
      primaryMuscleIds,
      secondaryMuscleIds,
      equipmentIds,
      categoryId,
      difficulty,
      mechanic,
      force,
      locations,
    } = dto;

    if (name !== undefined && !name.trim()) {
      throw new BadRequestException('Exercise name is required.');
    }

    if (categoryId !== undefined) {
      await this.validateCategory(categoryId);
    }

    const data: Prisma.ExerciseUpdateInput = {
      difficulty,
      mechanic,
      force,
      locations,

      ...(categoryId !== undefined && {
        category: {
          connect: { id: categoryId },
        },
      }),
    };

    // Update localized text without replacing omitted fields.
    if (
      [name, description, instructions, tips, commonMistakes, safetyNotes].some(
        (value) => value !== undefined,
      )
    ) {
      data.translations = {
        updateMany: {
          where: {},
          data: {
            name: name?.trim(),
            description: description?.trim(),
            instructions,
            tips,
            commonMistakes,
            safetyNotes,
          },
        },
      };
    }

    // Replace muscle selections while preserving omitted roles.
    if (primaryMuscleIds !== undefined || secondaryMuscleIds !== undefined) {
      const primaryIds =
        primaryMuscleIds ??
        exercise.muscles
          .filter(({ role }) => role === ExerciseMuscleRole.PRIMARY)
          .map(({ muscleId }) => muscleId);

      const secondaryIds =
        secondaryMuscleIds ??
        exercise.muscles
          .filter(({ role }) => role === ExerciseMuscleRole.SECONDARY)
          .map(({ muscleId }) => muscleId);

      await this.validateMuscles(primaryIds, secondaryIds);

      data.muscles = {
        deleteMany: {
          role: {
            in: [ExerciseMuscleRole.PRIMARY, ExerciseMuscleRole.SECONDARY],
          },
        },
        create: this.buildMuscles(primaryIds, secondaryIds),
      };
    }

    // Replace equipment only when explicitly provided.
    if (equipmentIds !== undefined) {
      await this.validateEquipment(equipmentIds);

      data.equipment = {
        deleteMany: {},
        create: equipmentIds.map((equipmentId) => ({
          equipmentId,
        })),
      };
    }

    return this.prisma.exercise.update({
      where: {
        id: exerciseId,
        ownerId: userId,
        isActive: true,
      },
      data,
      select: {
        id: true,
      },
    });
  }

  // Soft-delete a private exercise and remove its favorite relation.
  async remove(userId: string, exerciseId: string) {
    await this.findOwnedExercise(userId, exerciseId);

    await this.prisma.$transaction([
      this.prisma.exercise.update({
        where: {
          id: exerciseId,
          ownerId: userId,
          isActive: true,
        },
        data: {
          isActive: false,
        },
      }),

      this.prisma.favoriteExercise.deleteMany({
        where: {
          exerciseId,
          userId,
        },
      }),
    ]);

    return {
      id: exerciseId,
    };
  }
}
