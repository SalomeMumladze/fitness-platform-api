import { PrismaClient, Language } from '../../src/generated/prisma/client';

export const equipment = [
  // Bodyweight
  { slug: 'bodyweight', ka: 'საკუთარი სხეულის წონა', en: 'Bodyweight' },

  // Free weights
  { slug: 'dumbbell', ka: 'ჰანტელი', en: 'Dumbbell' },
  { slug: 'barbell', ka: 'შტანგა', en: 'Barbell' },
  { slug: 'kettlebell', ka: 'გირა', en: 'Kettlebell' },
  { slug: 'ez-bar', ka: 'მოხრილი შტანგა', en: 'EZ Bar' },
  { slug: 'trap-bar', ka: 'ექვსკუთხა შტანგა', en: 'Trap Bar' },
  { slug: 'weight-plate', ka: 'სიმძიმის დისკი', en: 'Weight Plate' },

  // Machines
  { slug: 'machine', ka: 'ტრენაჟორი', en: 'Machine' },
  { slug: 'cable', ka: 'ბლოკური ტრენაჟორი', en: 'Cable Machine' },
  { slug: 'smith-machine', ka: 'სმიტის ტრენაჟორი', en: 'Smith Machine' },
  { slug: 'leg-press', ka: 'ფეხის პრესის ტრენაჟორი', en: 'Leg Press' },

  // Strength equipment
  { slug: 'bench', ka: 'სავარჯიშო სკამი', en: 'Bench' },
  { slug: 'squat-rack', ka: 'შტანგის სადგამი', en: 'Squat Rack' },
  { slug: 'pull-up-bar', ka: 'ტურნიკი', en: 'Pull-up Bar' },
  { slug: 'dip-bars', ka: 'ორძელი', en: 'Dip Bars' },
  { slug: 'landmine', ka: 'შტანგის საყრდენი', en: 'Landmine' },

  // Functional equipment
  { slug: 'resistance-band', ka: 'რეზინის ლენტი', en: 'Resistance Band' },
  {
    slug: 'suspension-trainer',
    ka: 'სავარჯიშო ღვედები',
    en: 'Suspension Trainer',
  },
  { slug: 'medicine-ball', ka: 'დამძიმებული ბურთი', en: 'Medicine Ball' },
  { slug: 'stability-ball', ka: 'ფიტნესის ბურთი', en: 'Stability Ball' },
  { slug: 'step-platform', ka: 'სტეპ პლატფორმა', en: 'Step Platform' },
  { slug: 'ab-wheel', ka: 'მუცლის სავარჯიშო ბორბალი', en: 'Ab Wheel' },
  { slug: 'battle-rope', ka: 'სავარჯიშო თოკი', en: 'Battle Rope' },

  // Cardio equipment
  { slug: 'treadmill', ka: 'სარბენი ბილიკი', en: 'Treadmill' },
  { slug: 'exercise-bike', ka: 'ველოტრენაჟორი', en: 'Exercise Bike' },
  { slug: 'rowing-machine', ka: 'ნიჩბოსნობის ტრენაჟორი', en: 'Rowing Machine' },
  { slug: 'elliptical', ka: 'ელიფსური ტრენაჟორი', en: 'Elliptical' },
  { slug: 'jump-rope', ka: 'სახტუნაო', en: 'Jump Rope' },

  // Mobility & recovery
  { slug: 'mat', ka: 'სავარჯიშო ხალიჩა', en: 'Exercise Mat' },
  { slug: 'foam-roller', ka: 'მასაჟის როლერი', en: 'Foam Roller' },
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
