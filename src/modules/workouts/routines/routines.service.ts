import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';
import type { Language } from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import { CreateRoutineDto } from './dto/create-routine.dto';
import { UpdateRoutineDto } from './dto/update-routine.dto';
import { RoutineExerciseDto } from './dto/routine-exercise.dto';

import {
  mapRoutine,
  routineSelect,
  type RoutineRecord,
} from './mappers/routine.mapper';

import { validateRoutineExercises } from './utils/validate-routine-exercises';
import { buildRoutineExercises } from './utils/build-routine-exercises';
import { mapRoutineToCreate } from './utils/map-routine-to-create';

@Injectable()
export class RoutinesService {
  constructor(private readonly prisma: PrismaService) {}

  private buildAccess(userId: string): Prisma.WorkoutRoutineWhereInput {
    return {
      userId,
      deletedAt: null,
    };
  }

  private async findRoutine(
    id: string,
    userId: string,
  ): Promise<RoutineRecord> {
    const routine = await this.prisma.workoutRoutine.findFirst({
      where: {
        id,
        ...this.buildAccess(userId),
      },
      select: routineSelect,
    });

    if (!routine) {
      throw new NotFoundException('Workout routine not found.');
    }

    return routine;
  }

  private async validateExercises(
    userId: string,
    exercises: RoutineExerciseDto[],
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    validateRoutineExercises(exercises);

    const exerciseIds = [
      ...new Set(exercises.map((exercise) => exercise.exerciseId)),
    ];

    const count = await tx.exercise.count({
      where: {
        id: { in: exerciseIds },
        isActive: true,
        deletedAt: null,

        OR: [{ ownerId: null }, { ownerId: userId }],
      },
    });

    if (count !== exerciseIds.length) {
      throw new BadRequestException('One or more exercises are unavailable.');
    }
  }

  private handleWriteError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      ['P2025', 'P2034'].includes(error.code)
    ) {
      throw new ConflictException(
        'The routine has changed. Please refresh and try again.',
      );
    }

    throw error;
  }

  async findAll(userId: string, language: Language) {
    const routines = await this.prisma.workoutRoutine.findMany({
      where: this.buildAccess(userId),

      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],

      select: routineSelect,
    });

    return routines.map((routine) => mapRoutine(routine, language));
  }

  async findOne(id: string, userId: string, language: Language) {
    const routine = await this.findRoutine(id, userId);

    return mapRoutine(routine, language);
  }

  async create(userId: string, dto: CreateRoutineDto, language: Language) {
    const name = dto.name.trim();

    if (!name) {
      throw new BadRequestException('Routine name is required.');
    }

    try {
      const routine = await this.prisma.$transaction(
        async (tx) => {
          await this.validateExercises(userId, dto.exercises, tx);

          return tx.workoutRoutine.create({
            data: {
              userId,
              name,
              description: dto.description?.trim() || null,

              exercises: {
                create: buildRoutineExercises(dto.exercises),
              },
            },

            select: routineSelect,
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );

      return mapRoutine(routine, language);
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  async update(
    id: string,
    userId: string,
    dto: UpdateRoutineDto,
    language: Language,
  ) {
    const existing = await this.findRoutine(id, userId);

    if (dto.name === null || dto.exercises === null) {
      throw new BadRequestException('Name and exercises cannot be null.');
    }

    const name = dto.name?.trim();

    if (name !== undefined && !name) {
      throw new BadRequestException('Routine name is required.');
    }

    if (
      dto.name === undefined &&
      dto.description === undefined &&
      dto.exercises === undefined
    ) {
      return mapRoutine(existing, language);
    }

    try {
      const routine = await this.prisma.$transaction(
        async (tx) => {
          const data: Prisma.WorkoutRoutineUpdateInput = {
            ...(name !== undefined && { name }),

            ...(dto.description !== undefined && {
              description: dto.description?.trim() || null,
            }),
          };

          if (dto.exercises !== undefined) {
            await this.validateExercises(userId, dto.exercises, tx);

            data.exercises = {
              deleteMany: {},
              create: buildRoutineExercises(dto.exercises),
            };
          }

          return tx.workoutRoutine.update({
            where: {
              id,
              userId,
              deletedAt: null,
              updatedAt: existing.updatedAt,
            },

            data,
            select: routineSelect,
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );

      return mapRoutine(routine, language);
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  async remove(id: string, userId: string) {
    const result = await this.prisma.workoutRoutine.updateMany({
      where: {
        id,
        ...this.buildAccess(userId),
      },

      data: {
        deletedAt: new Date(),
      },
    });

    if (!result.count) {
      throw new NotFoundException('Workout routine not found.');
    }

    return {
      id,
      deleted: true,
    };
  }

  async duplicate(id: string, userId: string, language: Language) {
    const routine = await this.findRoutine(id, userId);

    return this.create(userId, mapRoutineToCreate(routine), language);
  }
}
