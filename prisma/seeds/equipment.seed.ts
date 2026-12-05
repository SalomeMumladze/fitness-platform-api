import { PrismaClient, Language } from '../../src/generated/prisma/client';

const equipment = [
  { slug: 'dumbbell', ka: 'ჰანტელი', en: 'Dumbbell' },
  { slug: 'barbell', ka: 'შტანგა', en: 'Barbell' },
  { slug: 'kettlebell', ka: 'გირა', en: 'Kettlebell' },
  { slug: 'resistance-band', ka: 'რეზინის ლენტი', en: 'Resistance band' },
  { slug: 'cable', ka: 'ბლოკური ტრენაჟორი', en: 'Cable machine' },
  { slug: 'machine', ka: 'ტრენაჟორი', en: 'Machine' },
  { slug: 'bench', ka: 'სავარჯიშო სკამი', en: 'Bench' },
  { slug: 'pull-up-bar', ka: 'ტურნიკი', en: 'Pull-up bar' },
  { slug: 'mat', ka: 'სავარჯიშო ხალიჩა', en: 'Exercise mat' },
  { slug: 'treadmill', ka: 'სარბენი ბილიკი', en: 'Treadmill' },
  { slug: 'jump-rope', ka: 'სახტუნაო', en: 'Jump rope' },
  { slug: 'exercise-bike', ka: 'ველოტრენაჟორი', en: 'Exercise bike' },
  { slug: 'foam-roller', ka: 'მასაჟის როლერი', en: 'Foam roller' },
  { slug: 'medicine-ball', ka: 'სამედიცინო ბურთი', en: 'Medicine ball' },
  { slug: 'stability-ball', ka: 'ფიტნესის ბურთი', en: 'Stability ball' },
  { slug: 'ez-bar', ka: 'მოხრილი შტანგა', en: 'EZ bar' },
];

export async function seedEquipment(prisma: PrismaClient) {
  for (const item of equipment) {
    const record = await prisma.equipment.upsert({
      where: { slug: item.slug },
      update: {},
      create: { slug: item.slug },
    });

    const translations = [
      { language: Language.KA, name: item.ka },
      { language: Language.EN, name: item.en },
    ];

    for (const translation of translations) {
      await prisma.equipmentTranslation.upsert({
        where: {
          equipmentId_language: {
            equipmentId: record.id,
            language: translation.language,
          },
        },
        update: { name: translation.name },
        create: {
          equipmentId: record.id,
          ...translation,
        },
      });
    }
  }

  console.log(`Seeded ${equipment.length} equipment items.`);
}
