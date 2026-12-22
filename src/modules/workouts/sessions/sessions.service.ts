import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UpdateSessionDto } from './dto/update-session.dto';
import { SessionVersionDto } from './dto/session-version.dto';

import type { SessionRecord } from './mappers/session.mapper';

import { validateSessionExercises } from './utils/validate-session-exercises';
import { syncSessionExercises } from './utils/sync-session-exercises';
import { Prisma } from '../../../generated/prisma/client';

import {
  WorkoutSessionStatus,
  type Language,
} from '../../../generated/prisma/enums';

import { PrismaService } from '../../../prisma/prisma.service';

import { routineSelect } from '../routines/mappers/routine.mapper';

import { StartSessionDto } from './dto/tart-session.dto';

import { mapSession, sessionSelect } from './mappers/session.mapper';

import { buildSessionSnapshot } from './utils/build-session-snapshot';

import { SessionHistoryQueryDto } from './dto/session-history-query.dto';
import { UpdateSessionHistoryDto } from './dto/update-session-history.dto';

import { mapSessionHistory } from './mappers/session-history.mapper';
import {
  resolvePlannerTask,
  markPlannerTaskStarted,
  markPlannerTaskCompleted,
  restorePlannerTask,
} from './utils/planner-session.utils';

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  private buildAccess(userId: string): Prisma.WorkoutSessionWhereInput {
    return {
      userId,
      deletedAt: null,
    };
  }

  private buildActiveAccess(userId: string): Prisma.WorkoutSessionWhereInput {
    return {
      ...this.buildAccess(userId),
      status: WorkoutSessionStatus.IN_PROGRESS,
    };
  }
  private async findActiveSession(
    tx: Prisma.TransactionClient,
    id: string,
    userId: string,
  ): Promise<SessionRecord> {
    const session = await tx.workoutSession.findFirst({
      where: {
        id,
        ...this.buildActiveAccess(userId),
      },

      select: sessionSelect,
    });

    if (!session) {
      throw new NotFoundException('Active workout session not found.');
    }

    return session;
  }
  private handleWriteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException(
          'Workout data conflicts with existing data.',
        );
      }

      if (['P2025', 'P2034'].includes(error.code)) {
        throw new ConflictException(
          'Workout data has changed. Please refresh and try again.',
        );
      }
    }

    throw error;
  }

  async update(
    id: string,
    userId: string,
    dto: UpdateSessionDto,
    language: Language,
  ) {
    validateSessionExercises(dto.exercises);

    try {
      const session = await this.prisma.$transaction(
        async (tx) => {
          const existing = await this.findActiveSession(tx, id, userId);

          const version = await this.lockSession(
            tx,
            existing,
            userId,
            dto.updatedAt,
          );

          await syncSessionExercises(
            tx,
            existing,
            dto.exercises,
            userId,
            language,
          );

          return tx.workoutSession.update({
            where: {
              id,
              userId,
              status: WorkoutSessionStatus.IN_PROGRESS,
              deletedAt: null,
            },

            data: {
              name: dto.name.trim(),
              notes: dto.notes?.trim() || null,
              updatedAt: version,
            },

            select: sessionSelect,
          });
        },

        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          timeout: 30000,
        },
      );

      return mapSession(session);
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  async finish(id: string, userId: string, dto: SessionVersionDto) {
    try {
      const session = await this.prisma.$transaction(
        async (tx) => {
          const existing = await this.findActiveSession(tx, id, userId);

          const version = await this.lockSession(
            tx,
            existing,
            userId,
            dto.updatedAt,
          );

          const completedAt = new Date();

          const durationSeconds = Math.max(
            0,
            Math.floor(
              (completedAt.getTime() - existing.startedAt.getTime()) / 1000,
            ),
          );

          const updatedSession = await tx.workoutSession.update({
            where: {
              id,
              userId,
              status: WorkoutSessionStatus.IN_PROGRESS,
              deletedAt: null,
            },

            data: {
              status: WorkoutSessionStatus.COMPLETED,
              completedAt,
              durationSeconds,
              updatedAt: version,
            },

            select: sessionSelect,
          });

          await markPlannerTaskCompleted(
            tx,
            userId,
            existing.plannerTaskId,
            completedAt,
          );

          return updatedSession;
        },

        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );

      return mapSession(session);
    } catch (error) {
      this.handleWriteError(error);
    }
  }
  async cancel(id: string, userId: string, dto: SessionVersionDto) {
    try {
      const session = await this.prisma.$transaction(
        async (tx) => {
          const existing = await this.findActiveSession(tx, id, userId);

          const version = await this.lockSession(
            tx,
            existing,
            userId,
            dto.updatedAt,
          );

          const updatedSession = await tx.workoutSession.update({
            where: {
              id,
              userId,
              status: WorkoutSessionStatus.IN_PROGRESS,
              deletedAt: null,
            },

            data: {
              status: WorkoutSessionStatus.CANCELLED,
              cancelledAt: new Date(),
              updatedAt: version,
            },

            select: sessionSelect,
          });

          await restorePlannerTask(tx, userId, existing.plannerTaskId);

          return updatedSession;
        },

        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );

      return mapSession(session);
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  private async lockSession(
    tx: Prisma.TransactionClient,
    session: SessionRecord,
    userId: string,
    updatedAt: string,
  ): Promise<Date> {
    const expectedVersion = new Date(updatedAt);

    if (session.updatedAt.getTime() !== expectedVersion.getTime()) {
      throw new ConflictException('Workout has changed. Please refresh.');
    }

    const nextVersion = new Date(
      Math.max(Date.now(), session.updatedAt.getTime() + 1),
    );

    const result = await tx.workoutSession.updateMany({
      where: {
        id: session.id,
        ...this.buildActiveAccess(userId),
        updatedAt: expectedVersion,
      },

      data: {
        updatedAt: nextVersion,
      },
    });

    if (!result.count) {
      throw new ConflictException('Workout has changed. Please refresh.');
    }

    return nextVersion;
  }

  async findActive(userId: string) {
    const session = await this.prisma.workoutSession.findFirst({
      where: this.buildActiveAccess(userId),
      select: sessionSelect,
    });

    return session ? mapSession(session) : null;
  }

  async findOne(id: string, userId: string) {
    const session = await this.prisma.workoutSession.findFirst({
      where: {
        id,
        ...this.buildAccess(userId),
      },

      select: sessionSelect,
    });

    if (!session) {
      throw new NotFoundException('Workout session not found.');
    }

    return mapSession(session);
  }

  async start(userId: string, dto: StartSessionDto, language: Language) {
    try {
      const session = await this.prisma.$transaction(
        async (tx) => {
          const activeSession = await tx.workoutSession.findFirst({
            where: this.buildActiveAccess(userId),
            select: {
              id: true,
            },
          });

          if (activeSession) {
            throw new ConflictException({
              message: 'You already have an active workout.',
              sessionId: activeSession.id,
            });
          }

          const plannerTask = dto.plannerTaskId
            ? await resolvePlannerTask(
                tx,
                userId,
                dto.plannerTaskId,
                dto.routineId,
              )
            : null;

          const routineId = plannerTask?.routineId ?? dto.routineId;

          const routine = routineId
            ? await tx.workoutRoutine.findFirst({
                where: {
                  id: routineId,
                  userId,
                  deletedAt: null,
                },
                select: routineSelect,
              })
            : null;

          if (routineId && !routine) {
            throw new NotFoundException('Workout routine not found.');
          }

          if (routine) {
            const hasUnavailableExercises = routine.exercises.some(
              ({ exercise }) =>
                !exercise.isActive ||
                exercise.deletedAt !== null ||
                (exercise.ownerId !== null && exercise.ownerId !== userId),
            );

            if (hasUnavailableExercises) {
              throw new BadRequestException(
                'The routine contains unavailable exercises.',
              );
            }
          }

          const name = dto.name?.trim() || routine?.name || 'Workout';

          if (plannerTask) {
            await markPlannerTaskStarted(tx, userId, plannerTask.id);
          }

          return tx.workoutSession.create({
            data: {
              userId,

              routineId: routine?.id ?? null,
              routineName: routine?.name ?? null,
              plannerTaskId: plannerTask?.id ?? null,

              name,

              status: WorkoutSessionStatus.IN_PROGRESS,
              startedAt: new Date(),

              exercises: {
                create: routine ? buildSessionSnapshot(routine, language) : [],
              },
            },

            select: sessionSelect,
          });
        },

        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );

      return mapSession(session);
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  private buildHistoryAccess(userId: string): Prisma.WorkoutSessionWhereInput {
    return {
      ...this.buildAccess(userId),
      status: WorkoutSessionStatus.COMPLETED,
    };
  }

  private buildHistoryFilters(
    userId: string,
    query: SessionHistoryQueryDto,
  ): Prisma.WorkoutSessionWhereInput {
    const where = this.buildHistoryAccess(userId);

    if (query.search) {
      where.OR = [
        {
          name: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
        {
          routineName: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
        {
          exercises: {
            some: {
              exerciseName: {
                contains: query.search,
                mode: 'insensitive',
              },
              sets: {
                some: {
                  isCompleted: true,
                },
              },
            },
          },
        },
      ];
    }

    if (query.routineId) {
      where.routineId = query.routineId;
    }

    if (query.exerciseId) {
      where.exercises = {
        some: {
          exerciseId: query.exerciseId,

          sets: {
            some: {
              isCompleted: true,
            },
          },
        },
      };
    }

    if (query.from || query.to) {
      const from = query.from ? new Date(query.from) : undefined;

      const to = query.to ? new Date(query.to) : undefined;

      if (from && to && from >= to) {
        throw new BadRequestException('Invalid date range.');
      }

      where.completedAt = {
        ...(from && { gte: from }),
        ...(to && { lt: to }),
      };
    }

    return where;
  }

  async findHistory(userId: string, query: SessionHistoryQueryDto) {
    const { page = 1, limit = 20 } = query;

    const where = this.buildHistoryFilters(userId, query);

    const [sessions, total] = await this.prisma.$transaction(
      [
        this.prisma.workoutSession.findMany({
          where,

          orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],

          skip: (page - 1) * limit,
          take: limit,

          select: sessionSelect,
        }),

        this.prisma.workoutSession.count({
          where,
        }),
      ],
      {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );

    const totalPages = Math.ceil(total / limit);

    return {
      items: sessions.map(mapSessionHistory),

      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }
  async updateHistory(
    id: string,
    userId: string,
    dto: UpdateSessionHistoryDto,
    language: Language,
  ) {
    validateSessionExercises(dto.exercises);

    try {
      const session = await this.prisma.$transaction(
        async (tx) => {
          const existing = await tx.workoutSession.findFirst({
            where: {
              id,
              ...this.buildHistoryAccess(userId),
            },

            select: sessionSelect,
          });

          if (!existing) {
            throw new NotFoundException('Completed workout not found.');
          }

          const expectedVersion = new Date(dto.updatedAt);

          const nextVersion = new Date(
            Math.max(Date.now(), existing.updatedAt.getTime() + 1),
          );

          const result = await tx.workoutSession.updateMany({
            where: {
              id,
              ...this.buildHistoryAccess(userId),
              updatedAt: expectedVersion,
            },

            data: {
              updatedAt: nextVersion,
            },
          });

          if (!result.count) {
            throw new ConflictException('Workout has changed. Please refresh.');
          }

          await syncSessionExercises(
            tx,
            existing,
            dto.exercises,
            userId,
            language,
          );

          return tx.workoutSession.update({
            where: {
              id,
              userId,
              status: WorkoutSessionStatus.COMPLETED,
              deletedAt: null,
            },

            data: {
              name: dto.name.trim(),
              notes: dto.notes?.trim() || null,

              durationSeconds: dto.durationSeconds ?? existing.durationSeconds,

              updatedAt: nextVersion,
            },

            select: sessionSelect,
          });
        },

        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,

          timeout: 30000,
        },
      );

      return mapSession(session);
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  async removeHistory(id: string, userId: string) {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const existing = await tx.workoutSession.findFirst({
            where: {
              id,
              ...this.buildHistoryAccess(userId),
            },

            select: {
              id: true,
              plannerTaskId: true,
            },
          });

          if (!existing) {
            throw new NotFoundException('Completed workout not found.');
          }

          const result = await tx.workoutSession.updateMany({
            where: {
              id,
              ...this.buildHistoryAccess(userId),
            },

            data: {
              deletedAt: new Date(),
            },
          });

          if (result.count !== 1) {
            throw new ConflictException('Workout history has changed.');
          }

          await restorePlannerTask(tx, userId, existing.plannerTaskId);

          return {
            id,
            deleted: true,
          };
        },

        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      this.handleWriteError(error);
    }
  }
}
