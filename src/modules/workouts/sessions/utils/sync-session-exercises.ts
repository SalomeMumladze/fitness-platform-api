import { BadRequestException } from '@nestjs/common';

import type { Prisma } from '../../../../generated/prisma/client';
import type { Language } from '../../../../generated/prisma/enums';

import type { SessionRecord } from '../mappers/session.mapper';
import type { SessionExerciseDto } from '../dto/session-exercise.dto';

export async function syncSessionExercises(
  tx: Prisma.TransactionClient,
  session: SessionRecord,
  exercises: SessionExerciseDto[],
  userId: string,
  language: Language,
): Promise<void> {
  const existingExercises = new Map(
    session.exercises.map((exercise) => [exercise.id, exercise]),
  );

  const existingSetOwners = new Map(
    session.exercises.flatMap((exercise) =>
      exercise.sets.map((set) => [set.id, exercise.id] as const),
    ),
  );

  const incomingIds = exercises.map((exercise) => exercise.id);

  const newExercises = exercises.filter(
    (exercise) => !existingExercises.has(exercise.id),
  );

  if (newExercises.some((exercise) => !exercise.exerciseId)) {
    throw new BadRequestException('New exercises require an exercise ID.');
  }

  const newExerciseIds = [
    ...new Set(
      newExercises.flatMap((exercise) =>
        exercise.exerciseId ? [exercise.exerciseId] : [],
      ),
    ),
  ];

  const availableExercises = await tx.exercise.findMany({
    where: {
      id: { in: newExerciseIds },
      isActive: true,
      deletedAt: null,
      OR: [{ ownerId: null }, { ownerId: userId }],
    },

    select: {
      id: true,
      slug: true,

      translations: {
        select: {
          language: true,
          name: true,
        },
      },
    },
  });

  if (availableExercises.length !== newExerciseIds.length) {
    throw new BadRequestException('One or more exercises are unavailable.');
  }

  const availableExerciseMap = new Map(
    availableExercises.map((exercise) => [exercise.id, exercise]),
  );

  // Validate existing exercise and set identities.

  for (const exercise of exercises) {
    const existing = existingExercises.get(exercise.id);

    if (
      existing &&
      (existing.exerciseId !== exercise.exerciseId ||
        existing.trackingType !== exercise.trackingType)
    ) {
      throw new BadRequestException(
        'Existing exercise identity or tracking type cannot be changed.',
      );
    }

    for (const set of exercise.sets) {
      const owner = existingSetOwners.get(set.id);

      if (owner && owner !== exercise.id) {
        throw new BadRequestException(
          'A set cannot be moved to another exercise.',
        );
      }
    }
  }

  // Remove deleted exercises.

  await tx.workoutSessionExercise.deleteMany({
    where: {
      sessionId: session.id,
      id: { notIn: incomingIds },
    },
  });

  // Temporary negative positions prevent unique index
  // conflicts when reordering exercises.

  await tx.workoutSessionExercise.updateMany({
    where: {
      sessionId: session.id,
    },

    data: {
      sortOrder: {
        increment: -2147483648,
      },
    },
  });

  for (const exercise of exercises) {
    const existing = existingExercises.get(exercise.id);

    const exerciseData = {
      sortOrder: exercise.sortOrder,
      restSeconds: exercise.restSeconds,
      notes: exercise.notes?.trim() || null,
    };

    if (existing) {
      await tx.workoutSessionExercise.update({
        where: {
          id: existing.id,
          sessionId: session.id,
        },

        data: exerciseData,
      });
    } else {
      const source = exercise.exerciseId
        ? availableExerciseMap.get(exercise.exerciseId)
        : undefined;

      if (!source) {
        throw new BadRequestException('Exercise is unavailable.');
      }

      const translation =
        source.translations.find((item) => item.language === language) ??
        source.translations.find((item) => item.language === 'EN');

      await tx.workoutSessionExercise.create({
        data: {
          id: exercise.id,
          sessionId: session.id,

          exerciseId: source.id,
          exerciseName: translation?.name ?? source.slug,
          exerciseSlug: source.slug,

          trackingType: exercise.trackingType,

          ...exerciseData,
        },
      });
    }

    const existingSets = new Map(
      (existing?.sets ?? []).map((set) => [set.id, set]),
    );

    await tx.workoutSessionSet.deleteMany({
      where: {
        sessionExerciseId: exercise.id,

        id: {
          notIn: exercise.sets.map((set) => set.id),
        },
      },
    });

    await tx.workoutSessionSet.updateMany({
      where: {
        sessionExerciseId: exercise.id,
      },

      data: {
        sortOrder: {
          increment: -2147483648,
        },
      },
    });

    for (const set of exercise.sets) {
      const existingSet = existingSets.get(set.id);

      const setData = {
        sortOrder: set.sortOrder,
        type: set.type,

        weight: set.weight ?? null,
        reps: set.reps ?? null,
        durationSeconds: set.durationSeconds ?? null,
        distanceMeters: set.distanceMeters ?? null,

        isCompleted: set.isCompleted,

        completedAt: set.isCompleted
          ? (existingSet?.completedAt ?? new Date())
          : null,
      };

      if (existingSet) {
        await tx.workoutSessionSet.update({
          where: {
            id: existingSet.id,
            sessionExerciseId: exercise.id,
          },

          data: setData,
        });
      } else {
        await tx.workoutSessionSet.create({
          data: {
            id: set.id,
            sessionExerciseId: exercise.id,

            ...setData,
          },
        });
      }
    }
  }
}
