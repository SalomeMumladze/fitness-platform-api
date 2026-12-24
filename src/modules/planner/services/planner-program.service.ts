import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';

import {
  PlannerTaskType,
  TrainingProgramDifficulty,
  TrainingProgramStatus,
} from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import {
  SaveTrainingProgramDto,
  TrainingProgramQueryDto,
  DuplicateTrainingProgramDto,
} from '../dto/training-program.dto';

import {
  mapTrainingProgram,
  trainingProgramInclude,
} from '../mappers/training-program.mapper';

@Injectable()
export class PlannerProgramService {
  constructor(private readonly prisma: PrismaService) {}

  private async transaction<T>(
    callback: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.$transaction(callback, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,

        timeout: 30000,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ConflictException(
          'The program was modified concurrently. Please retry.',
        );
      }

      throw error;
    }
  }

  async findOrThrow(db: Prisma.TransactionClient, userId: string, id: string) {
    const program = await db.trainingProgram.findFirst({
      where: {
        id,
        userId,
      },

      include: trainingProgramInclude,
    });

    if (!program) {
      throw new NotFoundException('Training program not found.');
    }

    return program;
  }

  private async validateProgram(
    tx: Prisma.TransactionClient,
    userId: string,
    dto: SaveTrainingProgramDto,
  ) {
    const occupiedWeeks = new Set<number>();

    for (const phase of dto.phases) {
      if (
        phase.startWeek > phase.endWeek ||
        phase.endWeek > dto.durationWeeks
      ) {
        throw new BadRequestException('Invalid program phase range.');
      }

      for (let week = phase.startWeek; week <= phase.endWeek; week++) {
        if (occupiedWeeks.has(week)) {
          throw new BadRequestException('Program phases cannot overlap.');
        }

        occupiedWeeks.add(week);
      }
    }

    const routineIds = new Set<string>();

    const days = new Map<
      string,
      {
        workouts: number;
        restDays: number;
      }
    >();

    for (const workout of dto.workouts) {
      if (workout.weekNumber > dto.durationWeeks) {
        throw new BadRequestException('Workout exceeds the program duration.');
      }

      const key = `${workout.weekNumber}:${workout.weekday}`;

      const day = days.get(key) ?? {
        workouts: 0,
        restDays: 0,
      };

      if (workout.type === PlannerTaskType.WORKOUT) {
        if (!workout.routineId) {
          throw new BadRequestException('A workout routine is required.');
        }

        routineIds.add(workout.routineId);

        day.workouts++;
      } else {
        if (
          workout.routineId ||
          workout.scheduledTime ||
          workout.estimatedDurationMinutes != null ||
          workout.reminderMinutes?.length
        ) {
          throw new BadRequestException(
            'Rest days cannot contain workout scheduling options.',
          );
        }

        day.restDays++;
      }

      if (day.restDays > 1 || (day.restDays > 0 && day.workouts > 0)) {
        throw new BadRequestException(
          'A rest day cannot contain scheduled workouts.',
        );
      }

      if (day.workouts > 50) {
        throw new BadRequestException('Too many workouts on a program day.');
      }

      days.set(key, day);
    }

    const routines = await tx.workoutRoutine.findMany({
      where: {
        id: {
          in: [...routineIds],
        },

        userId,
        deletedAt: null,
      },

      select: {
        id: true,
        name: true,

        exercises: {
          select: {
            exercise: {
              select: {
                isActive: true,
                deletedAt: true,
                ownerId: true,
              },
            },
          },
        },
      },
    });

    if (routines.length !== routineIds.size) {
      throw new BadRequestException('One or more routines are unavailable.');
    }

    for (const routine of routines) {
      const unavailable = routine.exercises.some(
        ({ exercise }) =>
          !exercise.isActive ||
          exercise.deletedAt !== null ||
          (exercise.ownerId !== null && exercise.ownerId !== userId),
      );

      if (unavailable || routine.exercises.length === 0) {
        throw new BadRequestException(
          `Routine "${routine.name}" is unavailable or empty.`,
        );
      }
    }

    return new Map(routines.map((routine) => [routine.id, routine.name]));
  }

  private getProgramData(dto: SaveTrainingProgramDto) {
    return {
      name: dto.name.trim(),

      description: dto.description?.trim() || null,

      difficulty: dto.difficulty ?? TrainingProgramDifficulty.BEGINNER,

      durationWeeks: dto.durationWeeks,

      goal: dto.goal ?? null,

      isTemplate: dto.isTemplate ?? false,
    };
  }

  private async saveStructure(
    tx: Prisma.TransactionClient,
    programId: string,
    dto: SaveTrainingProgramDto,
    routines: Map<string, string>,
  ) {
    const phases: {
      id: string;
      startWeek: number;
      endWeek: number;
    }[] = [];

    const sortedPhases = [...dto.phases].sort(
      (a, b) => a.startWeek - b.startWeek,
    );

    for (let index = 0; index < sortedPhases.length; index++) {
      const phase = sortedPhases[index];

      const record = await tx.trainingProgramPhase.create({
        data: {
          programId,

          name: phase.name.trim(),

          description: phase.description?.trim() || null,

          startWeek: phase.startWeek,
          endWeek: phase.endWeek,

          sortOrder: index,

          isDeload: phase.isDeload ?? false,
        },
      });

      phases.push(record);
    }

    const dayOrders = new Map<string, number>();

    const sortedWorkouts = [...dto.workouts].sort(
      (a, b) =>
        a.weekNumber - b.weekNumber ||
        a.weekday - b.weekday ||
        (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
    );

    const workouts = sortedWorkouts.map((workout) => {
      const phase = phases.find(
        (item) =>
          workout.weekNumber >= item.startWeek &&
          workout.weekNumber <= item.endWeek,
      );

      const isWorkout = workout.type === PlannerTaskType.WORKOUT;

      const key = `${workout.weekNumber}:${workout.weekday}`;

      const sortOrder = dayOrders.get(key) ?? 0;

      dayOrders.set(key, sortOrder + 1);

      return {
        programId,

        phaseId: phase?.id ?? null,

        routineId: isWorkout ? (workout.routineId ?? null) : null,

        type: workout.type,

        title:
          workout.title?.trim() ||
          (isWorkout
            ? (routines.get(workout.routineId!) ?? 'Workout')
            : 'Rest day'),

        description: workout.description?.trim() || null,

        weekNumber: workout.weekNumber,
        weekday: workout.weekday,

        sortOrder,

        scheduledTime: isWorkout ? (workout.scheduledTime ?? null) : null,

        estimatedDurationMinutes: isWorkout
          ? (workout.estimatedDurationMinutes ?? null)
          : null,

        reminderMinutes: isWorkout
          ? [...(workout.reminderMinutes ?? [])].sort((a, b) => a - b)
          : [],
      };
    });

    if (workouts.length) {
      await tx.trainingProgramWorkout.createMany({
        data: workouts,
      });
    }
  }

  async findAll(userId: string, query: TrainingProgramQueryDto) {
    const search = query.search?.trim();

    const programs = await this.prisma.trainingProgram.findMany({
      where: {
        userId,

        ...(query.status
          ? { status: query.status }
          : {
              status: {
                not: TrainingProgramStatus.ARCHIVED,
              },
            }),

        ...(search
          ? {
              name: {
                contains: search,
                mode: 'insensitive',
              },
            }
          : {}),
      },

      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],

      include: trainingProgramInclude,
    });

    return {
      total: programs.length,

      items: programs.map(mapTrainingProgram),
    };
  }

  async findOne(userId: string, id: string) {
    return mapTrainingProgram(await this.findOrThrow(this.prisma, userId, id));
  }

  async create(userId: string, dto: SaveTrainingProgramDto) {
    return this.transaction(async (tx) => {
      const routines = await this.validateProgram(tx, userId, dto);

      const program = await tx.trainingProgram.create({
        data: {
          userId,
          ...this.getProgramData(dto),
        },
      });

      await this.saveStructure(tx, program.id, dto, routines);

      return mapTrainingProgram(await this.findOrThrow(tx, userId, program.id));
    });
  }

  async update(userId: string, id: string, dto: SaveTrainingProgramDto) {
    return this.transaction(async (tx) => {
      const program = await this.findOrThrow(tx, userId, id);

      if (
        program.status !== TrainingProgramStatus.DRAFT ||
        program._count.enrollments > 0
      ) {
        throw new ConflictException(
          'Only unused draft programs can be edited. Duplicate this program to create a new version.',
        );
      }

      const routines = await this.validateProgram(tx, userId, dto);

      await tx.trainingProgramWorkout.deleteMany({
        where: {
          programId: id,
        },
      });

      await tx.trainingProgramPhase.deleteMany({
        where: {
          programId: id,
        },
      });

      await tx.trainingProgram.update({
        where: { id },

        data: this.getProgramData(dto),
      });

      await this.saveStructure(tx, id, dto, routines);

      return mapTrainingProgram(await this.findOrThrow(tx, userId, id));
    });
  }

  async publish(userId: string, id: string) {
    return this.transaction(async (tx) => {
      const program = await this.findOrThrow(tx, userId, id);

      if (program.status === TrainingProgramStatus.ARCHIVED) {
        throw new ConflictException('Archived programs cannot be published.');
      }

      const hasWorkouts = program.workouts.some(
        (item) => item.type === PlannerTaskType.WORKOUT,
      );

      if (!hasWorkouts) {
        throw new BadRequestException(
          'Add at least one workout before publishing.',
        );
      }

      await this.validateProgram(tx, userId, {
        ...program,
        phases: program.phases,
        workouts: program.workouts,
      });

      const updated = await tx.trainingProgram.update({
        where: { id },

        data: {
          status: TrainingProgramStatus.PUBLISHED,
        },

        include: trainingProgramInclude,
      });

      return mapTrainingProgram(updated);
    });
  }

  async duplicate(
    userId: string,
    id: string,
    dto: DuplicateTrainingProgramDto,
  ) {
    const program = await this.findOrThrow(this.prisma, userId, id);

    return this.create(userId, {
      name: dto.name?.trim() || `${program.name} (Copy)`.slice(0, 150),

      description: program.description,

      difficulty: program.difficulty,
      goal: program.goal,

      durationWeeks: program.durationWeeks,
      isTemplate: program.isTemplate,

      phases: program.phases.map((phase) => ({
        name: phase.name,
        description: phase.description,
        startWeek: phase.startWeek,
        endWeek: phase.endWeek,
        isDeload: phase.isDeload,
      })),

      workouts: program.workouts.map((workout) => ({
        type: workout.type,
        routineId: workout.routineId,

        title: workout.title,
        description: workout.description,

        weekNumber: workout.weekNumber,
        weekday: workout.weekday,
        sortOrder: workout.sortOrder,

        scheduledTime: workout.scheduledTime,

        estimatedDurationMinutes: workout.estimatedDurationMinutes,

        reminderMinutes: workout.reminderMinutes,
      })),
    });
  }

  async archive(userId: string, id: string) {
    return this.transaction(async (tx) => {
      await this.findOrThrow(tx, userId, id);

      const updated = await tx.trainingProgram.update({
        where: { id },

        data: {
          status: TrainingProgramStatus.ARCHIVED,
        },

        include: trainingProgramInclude,
      });

      return mapTrainingProgram(updated);
    });
  }

  async remove(userId: string, id: string) {
    return this.transaction(async (tx) => {
      const program = await this.findOrThrow(tx, userId, id);

      if (program._count.enrollments > 0) {
        throw new ConflictException(
          'Programs with enrollment history must be archived instead of deleted.',
        );
      }

      await tx.trainingProgram.delete({
        where: { id },
      });

      return {
        id,
        deleted: true,
      };
    });
  }
}
