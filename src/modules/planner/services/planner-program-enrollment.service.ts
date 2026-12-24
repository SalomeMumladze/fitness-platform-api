import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';

import {
  PlannerTaskStatus,
  PlannerTaskType,
  TrainingProgramStatus,
  TrainingProgramEnrollmentStatus,
} from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import { MAX_PLANNER_TASKS_PER_DAY } from '../constants/planner.constants';

import { EnrollTrainingProgramDto } from '../dto/training-program.dto';

import {
  mapTrainingEnrollment,
  trainingEnrollmentInclude,
} from '../mappers/training-program.mapper';

import {
  addPlannerDays,
  formatPlannerDate,
  parsePlannerDate,
} from '../utils/planner-date.utils';

import {
  getPlannerToday,
  validatePlannerTimezone,
  resolvePlannerScheduledAt,
} from '../utils/planner-time.utils';

import { PlannerProgramService } from './planner-program.service';
import { PlannerSettingsService } from './planner-settings.service';
import { PlannerReminderService } from './planner-reminder.service';
import { PlannerOccurrenceService } from './planner-occurrence.service';

@Injectable()
export class PlannerProgramEnrollmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly programs: PlannerProgramService,
    private readonly settings: PlannerSettingsService,
    private readonly reminders: PlannerReminderService,
    private readonly occurrences: PlannerOccurrenceService,
  ) {}

  private async transaction<T>(
    callback: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.$transaction(callback, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,

        timeout: 60000,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2034' || error.code === 'P2002')
      ) {
        throw new ConflictException(
          'The calendar changed concurrently. Please retry.',
        );
      }

      throw error;
    }
  }

  private async findOrThrow(
    db: Prisma.TransactionClient,
    userId: string,
    id: string,
  ) {
    const enrollment = await db.trainingProgramEnrollment.findFirst({
      where: {
        id,
        userId,
      },

      include: trainingEnrollmentInclude,
    });

    if (!enrollment) {
      throw new NotFoundException('Training program enrollment not found.');
    }

    return enrollment;
  }

  async findAll(userId: string) {
    const records = await this.prisma.trainingProgramEnrollment.findMany({
      where: { userId },

      include: trainingEnrollmentInclude,

      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });

    return {
      total: records.length,

      items: records.map(mapTrainingEnrollment),
    };
  }

  async findOne(userId: string, id: string) {
    return mapTrainingEnrollment(
      await this.findOrThrow(this.prisma, userId, id),
    );
  }

  async enroll(
    userId: string,
    programId: string,
    dto: EnrollTrainingProgramDto,
  ) {
    return this.transaction(async (tx) => {
      const program = await this.programs.findOrThrow(tx, userId, programId);

      if (program.status !== TrainingProgramStatus.PUBLISHED) {
        throw new BadRequestException(
          'Only published programs can be started.',
        );
      }

      const settings = await this.settings.getSettings(userId, tx);

      const timezone = dto.timezone ?? settings.timezone;

      validatePlannerTimezone(timezone);

      const startDate = parsePlannerDate(dto.startDate);

      const today = getPlannerToday(timezone);

      if (formatPlannerDate(startDate) < today) {
        throw new BadRequestException(
          'Program start date cannot be in the past.',
        );
      }

      const endDate = addPlannerDays(startDate, program.durationWeeks * 7 - 1);

      const endExclusive = addPlannerDays(endDate, 1);

      const existing = await tx.trainingProgramEnrollment.findFirst({
        where: {
          userId,
          programId,

          status: {
            in: [
              TrainingProgramEnrollmentStatus.ACTIVE,
              TrainingProgramEnrollmentStatus.PAUSED,
            ],
          },
        },
      });

      if (existing) {
        throw new ConflictException(
          'This program already has an active enrollment.',
        );
      }

      const routineIds = [
        ...new Set(
          program.workouts
            .filter((item) => item.type === PlannerTaskType.WORKOUT)
            .map((item) => item.routineId)
            .filter((id): id is string => id !== null),
        ),
      ];

      const routines = await tx.workoutRoutine.findMany({
        where: {
          id: { in: routineIds },
          userId,
          deletedAt: null,
        },

        select: {
          id: true,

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

      const availableRoutineIds = new Set(
        routines
          .filter(
            (routine) =>
              routine.exercises.length > 0 &&
              routine.exercises.every(
                ({ exercise }) =>
                  exercise.isActive &&
                  exercise.deletedAt === null &&
                  (exercise.ownerId === null || exercise.ownerId === userId),
              ),
          )
          .map((routine) => routine.id),
      );

      for (const workout of program.workouts) {
        if (
          workout.type === PlannerTaskType.WORKOUT &&
          (!workout.routineId || !availableRoutineIds.has(workout.routineId))
        ) {
          throw new BadRequestException(
            `Routine for "${workout.title}" is unavailable.`,
          );
        }
      }

      // Materialize existing recurring workouts
      // before checking calendar capacity.

      let cursor = startDate;

      while (cursor < endExclusive) {
        const chunkEnd = new Date(
          Math.min(
            addPlannerDays(cursor, 42).getTime(),
            endExclusive.getTime(),
          ),
        );

        await this.occurrences.generate(tx, userId, cursor, chunkEnd);

        cursor = chunkEnd;
      }

      const existingDays = await tx.plannerTask.groupBy({
        by: ['scheduledDate'],

        where: {
          userId,

          scheduledDate: {
            gte: startDate,
            lt: endExclusive,
          },
        },

        _count: {
          _all: true,
        },

        _max: {
          sortOrder: true,
        },
      });

      const capacity = new Map(
        existingDays.map((day) => [
          formatPlannerDate(day.scheduledDate),
          {
            count: day._count._all,

            nextOrder: (day._max.sortOrder ?? -1) + 1,
          },
        ]),
      );

      const enrollment = await tx.trainingProgramEnrollment.create({
        data: {
          userId,
          programId,

          startDate,
          endDate,
          timezone,

          status: TrainingProgramEnrollmentStatus.ACTIVE,
        },
      });

      for (const workout of program.workouts) {
        const offset = (workout.weekNumber - 1) * 7 + workout.weekday - 1;

        const scheduledDate = addPlannerDays(startDate, offset);

        const key = formatPlannerDate(scheduledDate);

        const day = capacity.get(key) ?? {
          count: 0,
          nextOrder: 0,
        };

        if (day.count >= MAX_PLANNER_TASKS_PER_DAY) {
          throw new ConflictException(`Calendar capacity exceeded on ${key}.`);
        }

        const isWorkout = workout.type === PlannerTaskType.WORKOUT;

        const scheduledTime = isWorkout ? workout.scheduledTime : null;

        if (scheduledTime) {
          resolvePlannerScheduledAt(scheduledDate, scheduledTime, timezone);
        }

        const reminderMinutes = isWorkout ? workout.reminderMinutes : [];

        const task = await tx.plannerTask.create({
          data: {
            userId,

            type: workout.type,

            status: PlannerTaskStatus.PENDING,

            title: workout.title,
            description: workout.description,

            routineId: workout.routineId,

            scheduledDate,
            scheduledTime,
            timezone,

            estimatedDurationMinutes: isWorkout
              ? (workout.estimatedDurationMinutes ??
                settings.defaultWorkoutDuration)
              : null,

            reminderMinutes,

            sortOrder: day.nextOrder,

            programEnrollmentId: enrollment.id,
            programWorkoutId: workout.id,
          },
        });

        await this.reminders.synchronize(tx, {
          userId,
          taskId: task.id,

          reminderMinutes,

          enabled: settings.remindersEnabled,
        });

        capacity.set(key, {
          count: day.count + 1,
          nextOrder: day.nextOrder + 1,
        });
      }

      return mapTrainingEnrollment(
        await this.findOrThrow(tx, userId, enrollment.id),
      );
    });
  }

  async pause(userId: string, id: string) {
    return this.transaction(async (tx) => {
      const enrollment = await this.findOrThrow(tx, userId, id);

      if (enrollment.status !== TrainingProgramEnrollmentStatus.ACTIVE) {
        throw new ConflictException('Only active programs can be paused.');
      }

      for (const task of enrollment.tasks) {
        if (task.status === PlannerTaskStatus.PENDING) {
          await this.reminders.cancel(tx, userId, task.id);
        }
      }

      await tx.trainingProgramEnrollment.update({
        where: { id },

        data: {
          status: TrainingProgramEnrollmentStatus.PAUSED,

          pausedAt: new Date(),
        },
      });

      return mapTrainingEnrollment(await this.findOrThrow(tx, userId, id));
    });
  }

  async resume(userId: string, id: string) {
    return this.transaction(async (tx) => {
      const enrollment = await this.findOrThrow(tx, userId, id);

      if (enrollment.status !== TrainingProgramEnrollmentStatus.PAUSED) {
        throw new ConflictException('Only paused programs can be resumed.');
      }

      const settings = await this.settings.getSettings(userId, tx);

      await tx.trainingProgramEnrollment.update({
        where: { id },

        data: {
          status: TrainingProgramEnrollmentStatus.ACTIVE,

          pausedAt: null,
        },
      });

      const tasks = await tx.plannerTask.findMany({
        where: {
          userId,
          programEnrollmentId: id,
          status: PlannerTaskStatus.PENDING,
        },

        select: {
          id: true,
          reminderMinutes: true,
        },
      });

      for (const task of tasks) {
        await this.reminders.synchronize(tx, {
          userId,
          taskId: task.id,

          reminderMinutes: task.reminderMinutes,

          enabled: settings.remindersEnabled,
        });
      }

      return mapTrainingEnrollment(await this.findOrThrow(tx, userId, id));
    });
  }

  async cancel(userId: string, id: string) {
    return this.transaction(async (tx) => {
      const enrollment = await this.findOrThrow(tx, userId, id);

      if (
        enrollment.status !== TrainingProgramEnrollmentStatus.ACTIVE &&
        enrollment.status !== TrainingProgramEnrollmentStatus.PAUSED
      ) {
        throw new ConflictException('This enrollment cannot be cancelled.');
      }

      if (
        enrollment.tasks.some(
          (task) => task.status === PlannerTaskStatus.IN_PROGRESS,
        )
      ) {
        throw new ConflictException(
          'Finish or cancel the active workout first.',
        );
      }

      for (const task of enrollment.tasks) {
        if (task.status === PlannerTaskStatus.PENDING) {
          await this.reminders.cancel(tx, userId, task.id);
        }
      }

      await tx.plannerTask.updateMany({
        where: {
          userId,
          programEnrollmentId: id,
          status: PlannerTaskStatus.PENDING,
        },

        data: {
          status: PlannerTaskStatus.SKIPPED,
        },
      });

      await tx.trainingProgramEnrollment.update({
        where: { id },

        data: {
          status: TrainingProgramEnrollmentStatus.CANCELLED,

          cancelledAt: new Date(),
          pausedAt: null,
        },
      });

      return mapTrainingEnrollment(await this.findOrThrow(tx, userId, id));
    });
  }

  async complete(userId: string, id: string) {
    return this.transaction(async (tx) => {
      const enrollment = await this.findOrThrow(tx, userId, id);

      if (enrollment.status !== TrainingProgramEnrollmentStatus.ACTIVE) {
        throw new ConflictException('Only active programs can be completed.');
      }

      const unresolved = enrollment.tasks.some(
        (task) =>
          task.type === PlannerTaskType.WORKOUT &&
          (task.status === PlannerTaskStatus.PENDING ||
            task.status === PlannerTaskStatus.IN_PROGRESS),
      );

      if (unresolved) {
        throw new ConflictException(
          'Complete or skip all remaining workouts first.',
        );
      }

      await tx.trainingProgramEnrollment.update({
        where: { id },

        data: {
          status: TrainingProgramEnrollmentStatus.COMPLETED,

          completedAt: new Date(),
        },
      });

      return mapTrainingEnrollment(await this.findOrThrow(tx, userId, id));
    });
  }
}
