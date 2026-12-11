export interface GeorgianIngredient {
  usdaFdcId: string;
  grams: number;
}

export interface GeorgianTranslation {
  name: string;
  description: string;
  ingredients: string;
  aliases?: string[];
}

export interface GeorgianServing {
  code: string;
  grams: number;
  isDefault?: boolean;

  name: {
    KA: string;
    EN: string;
  };
}

export interface GeorgianFood {
  code: string;

  translations: {
    KA: GeorgianTranslation;
    EN: GeorgianTranslation;
  };

  ingredients: GeorgianIngredient[];

  cookedWeightGrams: number;

  servings: GeorgianServing[];
}
