import {
  PrismaClient,
  Language,
  ExerciseMuscleRole,
  type Prisma,
} from '../../src/generated/prisma/client';

import {
  ANATOMICAL_MUSCLES,
  MUSCLE_GROUPS,
  MUSCLE_SLUG_ALIASES,
} from '../../src/modules/exercises/constants/muscle.constants';

type MuscleSeed = {
  slug: string;
  en: string;
  ka: string;
};

// Rename when possible to preserve IDs. If both names already exist,
// merge relations into the canonical row before deleting the alias.
async function mergeAlias(
  tx: Prisma.TransactionClient,
  legacySlug: string,
  canonicalSlug: string,
) {
  const legacy = await tx.muscle.findUnique({
    where: { slug: legacySlug },
    include: { translations: true, exercises: true },
  });

  if (!legacy) return;

  const canonical = await tx.muscle.findUnique({
    where: { slug: canonicalSlug },
  });

  if (!canonical) {
    await tx.muscle.update({
      where: { id: legacy.id },
      data: { slug: canonicalSlug },
    });
    return;
  }

  for (const { exerciseId, role } of legacy.exercises) {
    const key = {
      exerciseId_muscleId: { exerciseId, muscleId: canonical.id },
    };

    const existing = await tx.exerciseMuscle.findUnique({ where: key });

    // A PRIMARY assignment wins if aliases were stored with different roles.
    const mergedRole =
      role === ExerciseMuscleRole.PRIMARY ||
      existing?.role === ExerciseMuscleRole.PRIMARY
        ? ExerciseMuscleRole.PRIMARY
        : ExerciseMuscleRole.SECONDARY;

    await tx.exerciseMuscle.upsert({
      where: key,
      update: { role: mergedRole },
      create: { exerciseId, muscleId: canonical.id, role: mergedRole },
    });
  }

  for (const { language, name } of legacy.translations) {
    await tx.muscleTranslation.upsert({
      where: { muscleId_language: { muscleId: canonical.id, language } },
      update: {},
      create: { muscleId: canonical.id, language, name },
    });
  }

  if (!canonical.imageUrl && legacy.imageUrl) {
    await tx.muscle.update({
      where: { id: canonical.id },
      data: { imageUrl: legacy.imageUrl },
    });
  }

  // Reparent any existing children before deleting the legacy row.
  if (canonical.parentId === legacy.id) {
    await tx.muscle.update({
      where: { id: canonical.id },
      data: { parentId: legacy.parentId === canonical.id ? null : legacy.parentId },
    });
  }

  await tx.muscle.updateMany({
    where: { parentId: legacy.id, id: { not: legacy.id } },
    data: { parentId: canonical.id },
  });

  // Only the alias's now-copied relations/translations cascade on deletion.
  await tx.muscle.delete({ where: { id: legacy.id } });
}

async function upsertMuscle(
  tx: Prisma.TransactionClient,
  item: MuscleSeed,
  parentId: string | null,
) {
  const muscle = await tx.muscle.upsert({
    where: { slug: item.slug },
    update: { parentId },
    create: { slug: item.slug, parentId },
  });

  for (const [language, name] of [
    [Language.KA, item.ka],
    [Language.EN, item.en],
  ] as const) {
    await tx.muscleTranslation.upsert({
      where: { muscleId_language: { muscleId: muscle.id, language } },
      update: { name },
      create: { muscleId: muscle.id, language, name },
    });
  }

  return muscle.id;
}

export async function seedMuscles(prisma: PrismaClient) {
  await prisma.$transaction(
    async (tx) => {
      for (const [legacy, canonical] of Object.entries(MUSCLE_SLUG_ALIASES)) {
        await mergeAlias(tx, legacy, canonical);
      }

      const groupIds = new Map<string, string>();

      for (const group of MUSCLE_GROUPS) {
        groupIds.set(group.slug, await upsertMuscle(tx, group, null));
      }

      for (const muscle of ANATOMICAL_MUSCLES) {
        const parentId = groupIds.get(muscle.parentSlug);

        if (!parentId) {
          throw new Error(`Unknown muscle group: ${muscle.parentSlug}`);
        }

        await upsertMuscle(tx, muscle, parentId);
      }
    },
    { timeout: 60_000 },
  );

  console.log(
    `Seeded ${MUSCLE_GROUPS.length} groups and ${ANATOMICAL_MUSCLES.length} anatomical targets.`,
  );
}
