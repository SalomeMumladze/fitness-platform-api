// Hevy group names, with the existing project's kebab-case slug convention.
export const MUSCLE_GROUPS = [
  { slug: 'abdominals', en: 'Abdominals', ka: 'მუცლის კუნთები' },
  { slug: 'abductors', en: 'Abductors', ka: 'ბარძაყის განმზიდველი კუნთები' },
  { slug: 'adductors', en: 'Adductors', ka: 'ბარძაყის მომზიდველი კუნთები' },
  { slug: 'biceps', en: 'Biceps', ka: 'ბიცეფსი' },
  { slug: 'calves', en: 'Calves', ka: 'წვივის უკანა კუნთები' },
  { slug: 'cardio', en: 'Cardio', ka: 'კარდიო' },
  { slug: 'chest', en: 'Chest', ka: 'მკერდი' },
  { slug: 'forearms', en: 'Forearms', ka: 'წინამხრები' },
  { slug: 'full-body', en: 'Full Body', ka: 'მთელი სხეული' },
  { slug: 'glutes', en: 'Glutes', ka: 'დუნდულები' },
  { slug: 'hamstrings', en: 'Hamstrings', ka: 'ბარძაყის უკანა კუნთები' },
  { slug: 'lats', en: 'Lats', ka: 'ზურგის ფართო კუნთები' },
  { slug: 'lower-back', en: 'Lower Back', ka: 'წელის კუნთები' },
  { slug: 'neck', en: 'Neck', ka: 'კისრის კუნთები' },
  { slug: 'quadriceps', en: 'Quadriceps', ka: 'ბარძაყის წინა კუნთები' },
  { slug: 'shoulders', en: 'Shoulders', ka: 'მხრები' },
  { slug: 'traps', en: 'Traps', ka: 'ტრაპეციული კუნთები' },
  { slug: 'triceps', en: 'Triceps', ka: 'ტრიცეფსი' },
  { slug: 'upper-back', en: 'Upper Back', ka: 'ზურგის ზედა კუნთები' },
  { slug: 'other', en: 'Other', ka: 'სხვა' },
] as const;

export type MuscleGroupSlug = (typeof MUSCLE_GROUPS)[number]['slug'];

export const MUSCLE_GROUP_SLUGS = MUSCLE_GROUPS.map(({ slug }) => slug);

type AnatomicalMuscle = {
  slug: string;
  en: string;
  ka: string;
  parentSlug: MuscleGroupSlug;
};

// The existing SVG's named subregions. These are classification targets,
// not assertions that imported exercises activate every child of a group.
export const ANATOMICAL_MUSCLES = [
  {
    slug: 'obliques',
    en: 'Obliques',
    ka: 'მუცლის ირიბი კუნთები',
    parentSlug: 'abdominals',
  },
  {
    slug: 'upper-abdominals',
    en: 'Upper Abdominals',
    ka: 'მუცლის ზედა ნაწილი',
    parentSlug: 'abdominals',
  },
  {
    slug: 'lower-abdominals',
    en: 'Lower Abdominals',
    ka: 'მუცლის ქვედა ნაწილი',
    parentSlug: 'abdominals',
  },
  {
    slug: 'upper-trapezius',
    en: 'Upper Trapezius',
    ka: 'ტრაპეციული კუნთის ზედა ნაწილი',
    parentSlug: 'traps',
  },
  {
    slug: 'middle-trapezius',
    en: 'Middle Trapezius',
    ka: 'ტრაპეციული კუნთის შუა ნაწილი',
    parentSlug: 'traps',
  },
  {
    slug: 'lower-trapezius',
    en: 'Lower Trapezius',
    ka: 'ტრაპეციული კუნთის ქვედა ნაწილი',
    parentSlug: 'traps',
  },
  {
    slug: 'anterior-deltoid',
    en: 'Anterior Deltoid',
    ka: 'დელტისებრი კუნთის წინა ნაწილი',
    parentSlug: 'shoulders',
  },
  {
    slug: 'lateral-deltoid',
    en: 'Lateral Deltoid',
    ka: 'დელტისებრი კუნთის გვერდითი ნაწილი',
    parentSlug: 'shoulders',
  },
  {
    slug: 'posterior-deltoid',
    en: 'Posterior Deltoid',
    ka: 'დელტისებრი კუნთის უკანა ნაწილი',
    parentSlug: 'shoulders',
  },
  {
    slug: 'upper-pectoralis',
    en: 'Upper Pectoralis',
    ka: 'მკერდის კუნთის ზედა ნაწილი',
    parentSlug: 'chest',
  },
  {
    slug: 'mid-lower-pectoralis',
    en: 'Mid / Lower Pectoralis',
    ka: 'მკერდის კუნთის შუა და ქვედა ნაწილი',
    parentSlug: 'chest',
  },
  {
    slug: 'long-head-bicep',
    en: 'Biceps Long Head',
    ka: 'ბიცეფსის გრძელი თავი',
    parentSlug: 'biceps',
  },
  {
    slug: 'short-head-bicep',
    en: 'Biceps Short Head',
    ka: 'ბიცეფსის მოკლე თავი',
    parentSlug: 'biceps',
  },
  {
    slug: 'long-head-triceps',
    en: 'Triceps Long Head',
    ka: 'ტრიცეფსის გრძელი თავი',
    parentSlug: 'triceps',
  },
  {
    slug: 'lateral-head-triceps',
    en: 'Triceps Lateral Head',
    ka: 'ტრიცეფსის გვერდითი თავი',
    parentSlug: 'triceps',
  },
  {
    slug: 'medial-head-triceps',
    en: 'Triceps Medial Head',
    ka: 'ტრიცეფსის მედიალური თავი',
    parentSlug: 'triceps',
  },
  {
    slug: 'wrist-flexors',
    en: 'Wrist Flexors',
    ka: 'მაჯის მომხრელი კუნთები',
    parentSlug: 'forearms',
  },
  {
    slug: 'wrist-extensors',
    en: 'Wrist Extensors',
    ka: 'მაჯის გამშლელი კუნთები',
    parentSlug: 'forearms',
  },
  {
    slug: 'vastus-lateralis',
    en: 'Vastus Lateralis',
    ka: 'ბარძაყის ლატერალური ფართო კუნთი',
    parentSlug: 'quadriceps',
  },
  {
    slug: 'vastus-medialis',
    en: 'Vastus Medialis',
    ka: 'ბარძაყის მედიალური ფართო კუნთი',
    parentSlug: 'quadriceps',
  },
  {
    slug: 'rectus-femoris',
    en: 'Rectus Femoris',
    ka: 'ბარძაყის სწორი კუნთი',
    parentSlug: 'quadriceps',
  },
  {
    slug: 'vastus-intermedius',
    en: 'Vastus Intermedius',
    ka: 'ბარძაყის შუალედური ფართო კუნთი',
    parentSlug: 'quadriceps',
  },
  {
    slug: 'medial-hamstrings',
    en: 'Medial Hamstrings',
    ka: 'ბარძაყის უკანა კუნთების მედიალური ნაწილი',
    parentSlug: 'hamstrings',
  },
  {
    slug: 'lateral-hamstrings',
    en: 'Lateral Hamstrings',
    ka: 'ბარძაყის უკანა კუნთების ლატერალური ნაწილი',
    parentSlug: 'hamstrings',
  },
  {
    slug: 'gluteus-maximus',
    en: 'Gluteus Maximus',
    ka: 'დუნდულას დიდი კუნთი',
    parentSlug: 'glutes',
  },
  {
    slug: 'gluteus-medius',
    en: 'Gluteus Medius',
    ka: 'დუნდულას საშუალო კუნთი',
    parentSlug: 'glutes',
  },
  {
    slug: 'gastrocnemius',
    en: 'Gastrocnemius',
    ka: 'წვივის ტყუპი კუნთი',
    parentSlug: 'calves',
  },
  {
    slug: 'soleus',
    en: 'Soleus',
    ka: 'კამბალასებრი კუნთი',
    parentSlug: 'calves',
  },
] as const satisfies readonly AnatomicalMuscle[];

// Only equivalent identifiers may be merged in the database.
// Don't collapse specific regions (e.g. obliques) into broad groups.
export const MUSCLE_SLUG_ALIASES = {
  abs: 'abdominals',
  quads: 'quadriceps',
  lowerback: 'lower-back',
  lower_back: 'lower-back',
  upper_back: 'upper-back',
  full_body: 'full-body',
  'traps-middle': 'middle-trapezius',
  'upper-trapzeius': 'upper-trapezius',
  'later-head-triceps': 'lateral-head-triceps',
  'outer-quadricep': 'vastus-lateralis',
  'inner-quadricep': 'vastus-medialis',
} as const;

export const normalizeMuscleSlug = (value: string): string => {
  const slug = value.trim().toLowerCase();

  return Object.prototype.hasOwnProperty.call(MUSCLE_SLUG_ALIASES, slug)
    ? MUSCLE_SLUG_ALIASES[slug as keyof typeof MUSCLE_SLUG_ALIASES]
    : slug.replace(/_/g, '-');
};

export const normalizeMuscleSlugs = (values: readonly string[]): string[] => [
  ...new Set(
    values
      .map(normalizeMuscleSlug)
      .filter((slug) => slug !== '' && slug !== 'all'),
  ),
];

// Basic SVG regions without a one-to-one Hevy group.
// Used only for filters, never for migrating or assigning exercise muscles.
export const normalizeMuscleFilterSlugs = (
  values: readonly string[],
): string[] => [
  ...new Set(
    normalizeMuscleSlugs(values).map((slug) => {
      switch (slug) {
        case 'front-shoulders':
        case 'rear-shoulders':
          return 'shoulders';
        case 'inner-thigh':
          return 'adductors';
        default:
          return slug;
      }
    }),
  ),
];
