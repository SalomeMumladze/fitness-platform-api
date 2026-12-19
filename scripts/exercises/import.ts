import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';
import { exerciseSeedListSchema } from '../../prisma/seeds/exercises/exercise-seed.schema';
import { resolveTrackingType } from 'scripts/exercises/tracking-types';

const dir = resolve(process.cwd(), 'scripts/exercises');
const read = (name: string): unknown =>
  JSON.parse(readFileSync(resolve(dir, name), 'utf8'));
const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const catalog = read('catalog.json') as {
  name: string;
  group: string;
  slug: string;
}[];
const reviewed = exerciseSeedListSchema.parse(read('reviewed.json'));
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required.');
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: url }),
});
const dryRun = process.argv.includes('--dry-run');
async function main() {
  const existing = await prisma.exercise.findMany({
    select: {
      slug: true,
      translations: { where: { language: 'EN' }, select: { name: true } },
    },
  });
  const slugs = new Set(existing.map((e) => e.slug));
  const names = new Set(
    existing.flatMap((e) => e.translations.map((t) => normalize(t.name))),
  );
  const exact = catalog.filter(
    (e) => slugs.has(e.slug) || names.has(normalize(e.name)),
  );
  console.log({
    catalog: catalog.length,
    exactMatches: exact.length,
    candidates: catalog.length - exact.length,
    reviewed: reviewed.length,
  });
  const [categories, muscles, equipment] = await Promise.all([
    prisma.exerciseCategory.findMany(),
    prisma.muscle.findMany(),
    prisma.equipment.findMany(),
  ]);
  const lookup = (rows: { slug: string; id: string }[], slug: string) => {
    const row = rows.find((r) => r.slug === slug);
    if (!row) throw new Error(`Unknown reference: ${slug}`);
    return row.id;
  };
  const pending = reviewed.filter(
    (e) => !slugs.has(e.slug) && !names.has(normalize(e.translations.EN.name)),
  );
  if (
    new Set(pending.map((e) => e.slug)).size !== pending.length ||
    new Set(pending.map((e) => normalize(e.translations.EN.name))).size !==
      pending.length
  )
    throw new Error('Duplicate reviewed exercise');
  const data = pending.map((e) => ({
    slug: e.slug,
    categoryId: lookup(categories, e.category),
    difficulty: e.difficulty,
    trackingType: e.trackingType ?? resolveTrackingType(e.slug),
    mechanic: e.mechanic,
    force: e.force,
    locations: e.locations,
    translations: {
      create: (['KA', 'EN'] as const).map((language) => ({
        language,
        ...e.translations[language],
      })),
    },
    muscles: {
      create: [
        ...e.primaryMuscles.map((slug) => ({
          muscleId: lookup(muscles, slug),
          role: 'PRIMARY' as const,
        })),
        ...e.secondaryMuscles.map((slug) => ({
          muscleId: lookup(muscles, slug),
          role: 'SECONDARY' as const,
        })),
      ],
    },
    equipment: {
      create: e.equipment.map((slug) => ({
        equipmentId: lookup(equipment, slug),
      })),
    },
  }));
  if (dryRun) {
    console.log(`Would import ${data.length} reviewed exercises`);
    return;
  }
  await prisma.$transaction(
    data.map((item) => prisma.exercise.create({ data: item })),
  );
  console.log(`Imported ${data.length} exercises`);
}
main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
