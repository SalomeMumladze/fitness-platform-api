import { PrismaClient, Language } from '../../../src/generated/prisma/client';

const equipment = [
  { slug: 'dumbbell', ka: 'ჰანტელი', en: 'Dumbbell' },
  { slug: 'barbell', ka: 'შტანგა', en: 'Barbell' },
  { slug: 'kettlebell', ka: 'გირა', en: 'Kettlebell' },
  { slug: 'resistance-band', ka: 'რეზინის ლენტი', en: 'Resistance Band' },
  { slug: 'cable', ka: 'ბლოკური ტრენაჟორი', en: 'Cable Machine' },
  { slug: 'machine', ka: 'ტრენაჟორი', en: 'Machine' },
  { slug: 'bench', ka: 'სავარჯიშო სკამი', en: 'Bench' },
  { slug: 'pull-up-bar', ka: 'ტურნიკი', en: 'Pull-up Bar' },
  { slug: 'mat', ka: 'სავარჯიშო ხალიჩა', en: 'Exercise Mat' },
  { slug: 'treadmill', ka: 'სარბენი ბილიკი', en: 'Treadmill' },
  { slug: 'jump-rope', ka: 'სახტუნაო', en: 'Jump Rope' },
  { slug: 'exercise-bike', ka: 'ველოტრენაჟორი', en: 'Exercise Bike' },
  { slug: 'foam-roller', ka: 'მასაჟის როლერი', en: 'Foam Roller' },
  { slug: 'medicine-ball', ka: 'დამძიმებული ბურთი', en: 'Medicine Ball' },
  { slug: 'stability-ball', ka: 'ფიტნესის ბურთი', en: 'Stability Ball' },
  { slug: 'ez-bar', ka: 'მოხრილი შტანგა', en: 'EZ Bar' },
  { slug: 'smith-machine', ka: 'სმიტის ტრენაჟორი', en: 'Smith Machine' },
  { slug: 'leg-press', ka: 'ფეხის პრესის ტრენაჟორი', en: 'Leg Press' },
  { slug: 'rowing-machine', ka: 'ნიჩბოსნობის ტრენაჟორი', en: 'Rowing Machine' },
  { slug: 'elliptical', ka: 'ელიფსური ტრენაჟორი', en: 'Elliptical' },
  { slug: 'step-platform', ka: 'სტეპ პლატფორმა', en: 'Step Platform' },
  {
    slug: 'suspension-trainer',
    ka: 'დაკიდებული სავარჯიშო ღვედები',
    en: 'Suspension Trainer',
  },
  { slug: 'ab-wheel', ka: 'მუცლის სავარჯიშო ბორბალი', en: 'Ab Wheel' },
  { slug: 'dip-bars', ka: 'ორძელი', en: 'Dip Bars' },
] as const;

export async function seedEquipment(prisma: PrismaClient) {
  await prisma.$transaction(async (tx) => {
    for (const item of equipment) {
      const record = await tx.equipment.upsert({
        where: { slug: item.slug },
        update: {},
        create: { slug: item.slug },
      });

      const translations = [
        { language: Language.KA, name: item.ka },
        { language: Language.EN, name: item.en },
      ];

      for (const translation of translations) {
        await tx.equipmentTranslation.upsert({
          where: {
            equipmentId_language: {
              equipmentId: record.id,
              language: translation.language,
            },
          },
          update: {
            name: translation.name,
          },
          create: {
            equipmentId: record.id,
            ...translation,
          },
        });
      }
    }
  });

  console.log(`Seeded ${equipment.length} equipment items.`);
}
