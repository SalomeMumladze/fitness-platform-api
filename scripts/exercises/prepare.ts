import 'dotenv/config';
import 'reflect-metadata';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../src/prisma/prisma.service';
import { GoogleTranslationProvider } from '../../src/modules/translation/providers/google-translation.provider';
import { TranslationService } from '../../src/modules/translation/translation.service';
import { exerciseSeedListSchema } from '../../prisma/seeds/exercises/exercise-seed.schema';
import type { ExerciseSeed } from '../../prisma/seeds/exercises/exercise-seed.types';
import { resolveTrackingType } from 'scripts/exercises/tracking-types';

const dir = resolve(process.cwd(), 'scripts/exercises');
const config = new ConfigService();
const prisma = new PrismaService(config);
const service = new TranslationService(
  prisma,
  new GoogleTranslationProvider(config),
);
const extraMuscles = [
  ['upper-back', 'Upper Back', 'ზურგის ზედა კუნთები'],
  ['neck', 'Neck', 'კისრის კუნთები'],
];
const extraEquipment = [
  ['gymnastic-rings', 'Gymnastic rings', 'ტანვარჯიშის რგოლები'],
  ['sled', 'Sled', 'სავარჯიშო მარხილი'],
  ['sandbag', 'Sandbag', 'ქვიშის ტომარა'],
  ['ski-erg', 'Ski erg', 'სათხილამურო ტრენაჟორი'],
  ['stair-machine', 'Stair machine', 'კიბის ტრენაჟორი'],
  ['wrist-roller', 'Wrist roller', 'მაჯის სავარჯიშო როლერი'],
];
async function main() {
  await prisma.$connect();
  const drafts = JSON.parse(
    readFileSync(resolve(dir, 'draft.json'), 'utf8'),
  ) as ExerciseSeed[];
  const texts = [
    ...new Set(
      drafts.flatMap((d) => {
        const t = d.translations.EN;
        return [t.name, t.description, ...t.instructions, ...t.safetyNotes];
      }),
    ),
  ];
  const translated = await service.translateBatch(texts, {
    sourceLanguage: 'EN',
    targetLanguage: 'KA',
  });
  const map = new Map(texts.map((t, i) => [t, translated[i]]));
  const tr = (s: string) => {
    const v = map.get(s);
    if (!v?.trim()) throw new Error(`Missing translation: ${s}`);
    return v;
  };
  const reviewed = exerciseSeedListSchema.parse(
    drafts.map((d) => {
      const t = d.translations.EN;
      return {
        ...d,
        trackingType: d.trackingType ?? resolveTrackingType(d.slug),
        translations: {
          EN: t,
          KA: {
            name: tr(t.name),
            description: tr(t.description),
            instructions: t.instructions.map(tr),
            tips: [],
            commonMistakes: [],
            safetyNotes: t.safetyNotes.map(tr),
          },
        },
      };
    }),
  );
  await prisma.$transaction(async (tx) => {
    for (const [slug, en, ka] of extraMuscles)
      await tx.muscle.upsert({
        where: { slug },
        update: {},
        create: {
          slug,
          translations: {
            create: [
              { language: 'EN', name: en },
              { language: 'KA', name: ka },
            ],
          },
        },
      });
    for (const [slug, en, ka] of extraEquipment)
      await tx.equipment.upsert({
        where: { slug },
        update: {},
        create: {
          slug,
          translations: {
            create: [
              { language: 'EN', name: en },
              { language: 'KA', name: ka },
            ],
          },
        },
      });
  });
  writeFileSync(
    resolve(dir, 'reviewed.json'),
    JSON.stringify(reviewed, null, 2) + '\n',
  );
  console.log(
    `Prepared ${reviewed.length} draft exercises. Review metadata before importing.`,
  );
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
