import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import {
  PrismaClient,
  Language,
  ExerciseMuscleRole,
} from '../../../src/generated/prisma/client';

import { exerciseSeedListSchema } from './exercise-seed.schema';
import type { ExerciseSeed } from './exercise-seed.types';

async function loadExercises(directory: string): Promise<ExerciseSeed[]> {
  const entries = await readdir(directory, {
    withFileTypes: true,
  });

  const exercises: ExerciseSeed[] = [];

  for (const entry of entries) {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      exercises.push(...(await loadExercises(path)));
      continue;
    }

    if (!entry.name.endsWith('.json')) continue;

    const content = await readFile(path, 'utf-8');

    exercises.push(...exerciseSeedListSchema.parse(JSON.parse(content)));
  }

  return exercises;
}

function getId(
  records: Map<string, string>,
  slug: string,
  entity: string,
): string {
  const id = records.get(slug);

  if (!id) {
    throw new Error(`${entity} not found: ${slug}`);
  }

  return id;
}

export async function seedExercises(prisma: PrismaClient) {
  const exercises = await loadExercises(
    join(process.cwd(), 'prisma/seeds/exercises/data'),
  );

  const slugs = exercises.map(({ slug }) => slug);

  if (new Set(slugs).size !== slugs.length) {
    throw new Error('Duplicate exercise slugs detected.');
  }

  const [categories, muscles, equipment] = await Promise.all([
    prisma.exerciseCategory.findMany({
      select: { id: true, slug: true },
    }),
    prisma.muscle.findMany({
      select: { id: true, slug: true },
    }),
    prisma.equipment.findMany({
      select: { id: true, slug: true },
    }),
  ]);

  const categoryMap = new Map(categories.map(({ slug, id }) => [slug, id]));

  const muscleMap = new Map(muscles.map(({ slug, id }) => [slug, id]));

  const equipmentMap = new Map(equipment.map(({ slug, id }) => [slug, id]));

  // Validate all references before writing to the database.
  for (const item of exercises) {
    getId(categoryMap, item.category, 'Category');

    for (const slug of [...item.primaryMuscles, ...item.secondaryMuscles]) {
      getId(muscleMap, slug, 'Muscle');
    }

    for (const slug of item.equipment) {
      getId(equipmentMap, slug, 'Equipment');
    }
  }

  for (const item of exercises) {
    const data = {
      categoryId: getId(categoryMap, item.category, 'Category'),
      difficulty: item.difficulty,
      mechanic: item.mechanic ?? null,
      force: item.force ?? null,
      locations: item.locations,

      ...(item.trackingType !== undefined && {
        trackingType: item.trackingType,
      }),
    };

    await prisma.$transaction(async (tx) => {
      const exercise = await tx.exercise.upsert({
        where: { slug: item.slug },
        update: data,
        create: {
          slug: item.slug,
          ...data,
        },
      });

      for (const language of [Language.KA, Language.EN]) {
        const translation = item.translations[language];

        await tx.exerciseTranslation.upsert({
          where: {
            exerciseId_language: {
              exerciseId: exercise.id,
              language,
            },
          },
          update: translation,
          create: {
            exerciseId: exercise.id,
            language,
            ...translation,
          },
        });
      }

      await tx.exerciseMuscle.deleteMany({
        where: { exerciseId: exercise.id },
      });

      const muscleRelations = [
        ...item.primaryMuscles.map((slug) => ({
          exerciseId: exercise.id,
          muscleId: getId(muscleMap, slug, 'Muscle'),
          role: ExerciseMuscleRole.PRIMARY,
        })),

        ...item.secondaryMuscles.map((slug) => ({
          exerciseId: exercise.id,
          muscleId: getId(muscleMap, slug, 'Muscle'),
          role: ExerciseMuscleRole.SECONDARY,
        })),
      ];

      if (muscleRelations.length) {
        await tx.exerciseMuscle.createMany({
          data: muscleRelations,
        });
      }

      await tx.exerciseEquipment.deleteMany({
        where: { exerciseId: exercise.id },
      });

      if (item.equipment.length) {
        await tx.exerciseEquipment.createMany({
          data: item.equipment.map((slug) => ({
            exerciseId: exercise.id,
            equipmentId: getId(equipmentMap, slug, 'Equipment'),
          })),
        });
      }
    });
  }

  console.log(`Seeded ${exercises.length} exercises.`);
}
