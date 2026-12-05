import { PrismaClient, Language } from '../../src/generated/prisma/client';

const categories = [
  { slug: 'strength', ka: 'ძალოვანი', en: 'Strength' },
  { slug: 'cardio', ka: 'კარდიო', en: 'Cardio' },
  { slug: 'stretching', ka: 'გაწელვა', en: 'Stretching' },
  { slug: 'mobility', ka: 'მობილობა', en: 'Mobility' },
  { slug: 'balance', ka: 'ბალანსი', en: 'Balance' },
  { slug: 'plyometrics', ka: 'პლიომეტრია', en: 'Plyometrics' },
  { slug: 'powerlifting', ka: 'ძალის სამჭიდი', en: 'Powerlifting' },
  { slug: 'weightlifting', ka: 'ძალოსნობა', en: 'Weightlifting' },
  { slug: 'calisthenics', ka: 'კალისთენიკა', en: 'Calisthenics' },
  { slug: 'functional', ka: 'ფუნქციური ვარჯიში', en: 'Functional Training' },
  { slug: 'hiit', ka: 'მაღალი ინტენსივობის ვარჯიში', en: 'HIIT' },
  { slug: 'endurance', ka: 'გამძლეობა', en: 'Endurance' },
  { slug: 'yoga', ka: 'იოგა', en: 'Yoga' },
  { slug: 'pilates', ka: 'პილატესი', en: 'Pilates' },
  { slug: 'rehabilitation', ka: 'რეაბილიტაცია', en: 'Rehabilitation' },
  { slug: 'recovery', ka: 'აღდგენა', en: 'Recovery' },
  { slug: 'warm-up', ka: 'გახურება', en: 'Warm-up' },
  { slug: 'cool-down', ka: 'ვარჯიშის შემდგომი გაგრილება', en: 'Cool-down' },
  { slug: 'breathing', ka: 'სუნთქვითი ვარჯიში', en: 'Breathing' },
  { slug: 'agility', ka: 'მოქნილობა და სისწრაფე', en: 'Agility' },
] as const;

export async function seedCategories(prisma: PrismaClient) {
  for (const item of categories) {
    const category = await prisma.exerciseCategory.upsert({
      where: { slug: item.slug },
      update: {},
      create: { slug: item.slug },
    });

    const translations = [
      { language: Language.KA, name: item.ka },
      { language: Language.EN, name: item.en },
    ];

    for (const translation of translations) {
      await prisma.exerciseCategoryTranslation.upsert({
        where: {
          categoryId_language: {
            categoryId: category.id,
            language: translation.language,
          },
        },
        update: { name: translation.name },
        create: {
          categoryId: category.id,
          ...translation,
        },
      });
    }
  }

  console.log(`Seeded ${categories.length} categories.`);
}
