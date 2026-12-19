import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';

import { resolveTrackingType } from 'scripts/exercises/tracking-types';

const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error('DATABASE_URL is required.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: url }),
});

const apply = process.argv.includes('--apply');

async function main() {
  const exercises = await prisma.exercise.findMany({
    where: {
      ownerId: null,
      deletedAt: null,
    },
    select: {
      id: true,
      slug: true,
      trackingType: true,
    },
  });

  const updates = exercises.flatMap((exercise) => {
    const trackingType = resolveTrackingType(exercise.slug);

    if (!trackingType || trackingType === exercise.trackingType) {
      return [];
    }

    return [
      {
        id: exercise.id,
        slug: exercise.slug,
        previous: exercise.trackingType,
        next: trackingType,
      },
    ];
  });

  const unresolved = exercises.filter(({ slug }) => !resolveTrackingType(slug));

  console.table(updates);

  console.log({
    total: exercises.length,
    classified: exercises.length - unresolved.length,
    updates: updates.length,
    unresolved: unresolved.length,
    mode: apply ? 'APPLY' : 'DRY_RUN',
  });

  if (!apply) return;

  const results = await prisma.$transaction(
    updates.map(({ id, previous, next }) =>
      prisma.exercise.updateMany({
        where: {
          id,
          ownerId: null,
          deletedAt: null,
          trackingType: previous,
        },
        data: {
          trackingType: next,
        },
      }),
    ),
  );

  console.log(
    `Updated ${results.reduce((sum, result) => sum + result.count, 0)} exercises.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
