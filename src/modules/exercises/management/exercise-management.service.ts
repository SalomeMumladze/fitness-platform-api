import {
  BadRequestException,
  ConflictException,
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

import { CreateExerciseDto } from './dto/create-exercise.dto';
import { UpdateExerciseDto } from './dto/update-exercise.dto';

import { ExerciseMediaManagementService } from './exercise-media-management.service';

import { buildExerciseManagementAccess } from '../utils/build-exercise-management-access';

import type { ExerciseManagementOptions } from '../types/exercise-management.types';

@Injectable()
export class ExerciseManagementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mediaService: ExerciseMediaManagementService,
  ) {}

  private async findExercise(
    options: ExerciseManagementOptions,
    exerciseId: string,
  ) {
    const exercise = await this.prisma.exercise.findFirst({
      where: {
        id: exerciseId,
        ...buildExerciseManagementAccess(options),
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

  private async validateCategory(categoryId: string) {
    const category = await this.prisma.exerciseCategory.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });

    if (!category) {
      throw new BadRequestException('Invalid exercise category.');
    }
  }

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

  // Create a system or user-owned exercise.
  async create(options: ExerciseManagementOptions, dto: CreateExerciseDto) {
    buildExerciseManagementAccess(options);

    const isCustom = options.scope === 'CUSTOM';

    const {
      name,
      description,
      categoryId,
      difficulty,
      trackingType,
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

    if (Object.values(dto).some((value) => value === null)) {
      throw new BadRequestException('Null values are not supported.');
    }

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
        ownerId: isCustom ? options.actor.id : null,

        slug: `${isCustom ? 'custom' : 'system'}-${randomUUID()}`,

        source: isCustom ? 'CUSTOM' : 'SYSTEM',

        categoryId,
        difficulty,
        trackingType,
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

  // Update exercise information and localized content.
  async update(
    options: ExerciseManagementOptions,
    exerciseId: string,
    dto: UpdateExerciseDto,
    language: Language = Language.KA,
  ) {
    const exercise = await this.findExercise(options, exerciseId);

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
      trackingType,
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
      trackingType,
      mechanic,
      force,
      locations,

      ...(categoryId !== undefined && {
        category: {
          connect: { id: categoryId },
        },
      }),
    };

    const translationData = {
      name: name?.trim(),
      description: description?.trim(),
      instructions,
      tips,
      commonMistakes,
      safetyNotes,
    };

    const hasTranslationChanges = Object.values(translationData).some(
      (value) => value !== undefined,
    );

    if (hasTranslationChanges) {
      if (options.scope === 'CUSTOM') {
        data.translations = {
          updateMany: {
            where: {},
            data: translationData,
          },
        };
      } else {
        data.translations = {
          upsert: {
            where: {
              exerciseId_language: {
                exerciseId,
                language,
              },
            },
            update: translationData,
            create: {
              language,
              name: name?.trim() ?? exercise.slug,
              description: description?.trim() ?? '',
              instructions: instructions ?? [],
              tips: tips ?? [],
              commonMistakes: commonMistakes ?? [],
              safetyNotes: safetyNotes ?? [],
            },
          },
        };
      }
    }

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

    if (equipmentIds !== undefined) {
      await this.validateEquipment(equipmentIds);

      data.equipment = {
        deleteMany: {},
        create: equipmentIds.map((equipmentId) => ({
          equipmentId,
        })),
      };
    }

    try {
      return await this.prisma.exercise.update({
        where: {
          id: exerciseId,
          updatedAt: exercise.updatedAt,
          ...buildExerciseManagementAccess(options),
        },
        data,
        select: {
          id: true,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new ConflictException(
          'Exercise changed concurrently. Please reload and retry.',
        );
      }

      throw error;
    }
  }

  // Hide or restore an exercise.
  async updateVisibility(
    options: ExerciseManagementOptions,
    exerciseId: string,
    isActive: boolean,
  ) {
    const result = await this.prisma.exercise.updateMany({
      where: {
        id: exerciseId,
        ...buildExerciseManagementAccess(options),
      },
      data: {
        isActive,
      },
    });

    if (!result.count) {
      throw new NotFoundException('Exercise not found.');
    }

    return {
      id: exerciseId,
      isActive,
    };
  }

  // Soft-delete exercise and clean up associated media.
  async remove(options: ExerciseManagementOptions, exerciseId: string) {
    return this.mediaService.removeExercise(options, exerciseId);
  }
}
