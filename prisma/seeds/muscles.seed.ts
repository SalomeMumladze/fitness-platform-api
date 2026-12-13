import { PrismaClient, Language } from '../../src/generated/prisma/client';

const muscles = [
  { slug: 'chest', ka: 'მკერდი', en: 'Chest' },
  { slug: 'lats', ka: 'ზურგის ფართო კუნთები', en: 'Lats' },
  { slug: 'traps', ka: 'ტრაპეციული კუნთები', en: 'Trapezius' },
  { slug: 'shoulders', ka: 'მხრები', en: 'Shoulders' },
  { slug: 'biceps', ka: 'ბიცეფსი', en: 'Biceps' },
  { slug: 'triceps', ka: 'ტრიცეფსი', en: 'Triceps' },
  { slug: 'forearms', ka: 'წინამხრები', en: 'Forearms' },
  { slug: 'abs', ka: 'მუცლის კუნთები', en: 'Abdominals' },
  { slug: 'obliques', ka: 'მუცლის ირიბი კუნთები', en: 'Obliques' },
  { slug: 'glutes', ka: 'დუნდულები', en: 'Glutes' },
  { slug: 'quadriceps', ka: 'ბარძაყის წინა კუნთები', en: 'Quadriceps' },
  { slug: 'hamstrings', ka: 'ბარძაყის უკანა კუნთები', en: 'Hamstrings' },
  { slug: 'calves', ka: 'წვივის კუნთები', en: 'Calves' },
  { slug: 'lower-back', ka: 'წელის კუნთები', en: 'Lower back' },
  { slug: 'adductors', ka: 'ბარძაყის მომზიდველი კუნთები', en: 'Adductors' },
  { slug: 'abductors', ka: 'ბარძაყის განმზიდველი კუნთები', en: 'Abductors' },
  { slug: 'upper-back', ka: 'ზურგის ზედა კუნთები', en: 'Upper Back' },
  { slug: 'neck', ka: 'კისრის კუნთები', en: 'Neck' },
];

export async function seedMuscles(prisma: PrismaClient) {
  for (const item of muscles) {
    const muscle = await prisma.muscle.upsert({
      where: { slug: item.slug },
      update: {},
      create: { slug: item.slug },
    });

    const translations = [
      { language: Language.KA, name: item.ka },
      { language: Language.EN, name: item.en },
    ];

    for (const translation of translations) {
      await prisma.muscleTranslation.upsert({
        where: {
          muscleId_language: {
            muscleId: muscle.id,
            language: translation.language,
          },
        },
        update: { name: translation.name },
        create: {
          muscleId: muscle.id,
          ...translation,
        },
      });
    }
  }

  console.log(`Seeded ${muscles.length} muscles.`);
}
