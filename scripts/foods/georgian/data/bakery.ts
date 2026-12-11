import { USDA_INGREDIENTS as I } from '../georgian.constants';
import type { GeorgianFood } from '../georgian.types';

export const bakeryFoods: GeorgianFood[] = [
  {
    code: 'imeretian-khachapuri',

    translations: {
      KA: {
        name: 'იმერული ხაჭაპური',
        description: 'ტრადიციული ქართული მრგვალი ხაჭაპური ყველის შიგთავსით.',
        ingredients: 'ხორბლის ფქვილი, იმერული ყველი, საფუარი, მარილი, ზეთი.',
        aliases: ['ხაჭაპური', 'იმერული'],
      },
      EN: {
        name: 'Imeretian Khachapuri',
        description: 'Traditional Georgian round cheese-filled bread.',
        ingredients: 'Wheat flour, Imeretian cheese, yeast, salt, oil.',
        aliases: ['khachapuri', 'imeruli'],
      },
    },

    ingredients: [
      { usdaFdcId: I.WHEAT_FLOUR, grams: 500 },
      { usdaFdcId: I.FETA, grams: 300 },
      { usdaFdcId: I.MOZZARELLA, grams: 300 },
      { usdaFdcId: I.YEAST, grams: 7 },
      { usdaFdcId: I.SALT, grams: 5 },
      { usdaFdcId: I.SUNFLOWER_OIL, grams: 20 },
    ],

    cookedWeightGrams: 1300,

    servings: [
      {
        code: 'slice',
        grams: 162.5,
        isDefault: true,
        name: { KA: '1 ნაჭერი', EN: '1 slice' },
      },
      {
        code: 'whole',
        grams: 650,
        name: { KA: '1 მთლიანი', EN: '1 whole' },
      },
    ],
  },

  {
    code: 'megrelian-khachapuri',

    translations: {
      KA: {
        name: 'მეგრული ხაჭაპური',
        description: 'ხაჭაპური ყველის შიგთავსითა და ზემოდან დამატებული ყველით.',
        ingredients: 'ხორბლის ფქვილი, ყველი, საფუარი, კვერცხი, მარილი, ზეთი.',
        aliases: ['ხაჭაპური', 'მეგრული'],
      },
      EN: {
        name: 'Megrelian Khachapuri',
        description:
          'Georgian cheese-filled bread topped with additional cheese.',
        ingredients: 'Wheat flour, cheese, yeast, egg, salt, oil.',
        aliases: ['khachapuri', 'megruli'],
      },
    },

    ingredients: [
      { usdaFdcId: I.WHEAT_FLOUR, grams: 500 },
      { usdaFdcId: I.FETA, grams: 300 },
      { usdaFdcId: I.MOZZARELLA, grams: 500 },
      { usdaFdcId: I.EGG, grams: 50 },
      { usdaFdcId: I.YEAST, grams: 7 },
      { usdaFdcId: I.SALT, grams: 5 },
      { usdaFdcId: I.SUNFLOWER_OIL, grams: 20 },
    ],

    cookedWeightGrams: 1550,

    servings: [
      {
        code: 'slice',
        grams: 193.75,
        isDefault: true,
        name: { KA: '1 ნაჭერი', EN: '1 slice' },
      },
      {
        code: 'whole',
        grams: 775,
        name: { KA: '1 მთლიანი', EN: '1 whole' },
      },
    ],
  },

  {
    code: 'adjarian-khachapuri',

    translations: {
      KA: {
        name: 'აჭარული ხაჭაპური',
        description: 'ნავის ფორმის ხაჭაპური ყველით, კვერცხითა და კარაქით.',
        ingredients: 'ხორბლის ფქვილი, ყველი, კვერცხი, კარაქი, საფუარი, მარილი.',
        aliases: ['ხაჭაპური', 'აჭარული'],
      },
      EN: {
        name: 'Adjarian Khachapuri',
        description: 'Boat-shaped Georgian cheese bread with egg and butter.',
        ingredients: 'Wheat flour, cheese, egg, butter, yeast, salt.',
        aliases: ['khachapuri', 'acharuli', 'adjaruli'],
      },
    },

    ingredients: [
      { usdaFdcId: I.WHEAT_FLOUR, grams: 250 },
      { usdaFdcId: I.FETA, grams: 150 },
      { usdaFdcId: I.MOZZARELLA, grams: 200 },
      { usdaFdcId: I.EGG, grams: 50 },
      { usdaFdcId: I.BUTTER, grams: 20 },
      { usdaFdcId: I.YEAST, grams: 4 },
      { usdaFdcId: I.SALT, grams: 3 },
    ],

    cookedWeightGrams: 750,

    servings: [
      {
        code: 'whole',
        grams: 750,
        isDefault: true,
        name: { KA: '1 მთლიანი', EN: '1 whole' },
      },
      {
        code: 'half',
        grams: 375,
        name: { KA: 'ნახევარი', EN: 'Half' },
      },
    ],
  },

  {
    code: 'lobiani',

    translations: {
      KA: {
        name: 'ლობიანი',
        description: 'ტრადიციული ქართული ცომეული ლობიოს შიგთავსით.',
        ingredients: 'ხორბლის ფქვილი, წითელი ლობიო, ზეთი, საფუარი, მარილი.',
      },
      EN: {
        name: 'Lobiani',
        description: 'Traditional Georgian bean-filled bread.',
        ingredients: 'Wheat flour, red kidney beans, oil, yeast, salt.',
        aliases: ['bean bread'],
      },
    },

    ingredients: [
      { usdaFdcId: I.WHEAT_FLOUR, grams: 500 },
      { usdaFdcId: I.KIDNEY_BEANS, grams: 600 },
      { usdaFdcId: I.SUNFLOWER_OIL, grams: 40 },
      { usdaFdcId: I.YEAST, grams: 7 },
      { usdaFdcId: I.SALT, grams: 8 },
    ],

    cookedWeightGrams: 1350,

    servings: [
      {
        code: 'slice',
        grams: 168.75,
        isDefault: true,
        name: { KA: '1 ნაჭერი', EN: '1 slice' },
      },
      {
        code: 'whole',
        grams: 675,
        name: { KA: '1 მთლიანი', EN: '1 whole' },
      },
    ],
  },

  {
    code: 'mchadi',

    translations: {
      KA: {
        name: 'მჭადი',
        description: 'ტრადიციული ქართული სიმინდის პური.',
        ingredients: 'სიმინდის ფქვილი, წყალი, მარილი, ზეთი.',
      },
      EN: {
        name: 'Mchadi',
        description: 'Traditional Georgian cornbread.',
        ingredients: 'Cornmeal, water, salt, oil.',
        aliases: ['cornbread'],
      },
    },

    ingredients: [
      { usdaFdcId: I.CORNMEAL_WHITE, grams: 400 },
      { usdaFdcId: I.SUNFLOWER_OIL, grams: 20 },
      { usdaFdcId: I.SALT, grams: 3 },
    ],

    cookedWeightGrams: 600,

    servings: [
      {
        code: 'piece',
        grams: 100,
        isDefault: true,
        name: { KA: '1 ცალი', EN: '1 piece' },
      },
    ],
  },

  {
    code: 'chvishtari',

    translations: {
      KA: {
        name: 'ჭვიშტარი',
        description: 'ტრადიციული ქართული მჭადი ყველით.',
        ingredients: 'სიმინდის ფქვილი, სულგუნი, წყალი, ზეთი, მარილი.',
      },
      EN: {
        name: 'Chvishtari',
        description: 'Traditional Georgian cheese-filled cornbread.',
        ingredients: 'Cornmeal, Sulguni cheese, water, oil, salt.',
        aliases: ['cheese cornbread'],
      },
    },

    ingredients: [
      { usdaFdcId: I.CORNMEAL_WHITE, grams: 400 },
      { usdaFdcId: I.MOZZARELLA, grams: 300 },
      { usdaFdcId: I.SUNFLOWER_OIL, grams: 30 },
      { usdaFdcId: I.SALT, grams: 3 },
    ],

    cookedWeightGrams: 900,

    servings: [
      {
        code: 'piece',
        grams: 150,
        isDefault: true,
        name: { KA: '1 ცალი', EN: '1 piece' },
      },
    ],
  },
];
