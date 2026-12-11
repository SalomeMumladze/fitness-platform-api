export interface GeorgianFood {
 code: string;
 translations: Record<'KA'|'EN',{name:string;description:string;ingredients:string;aliases?:string[]}>;
 ingredients: {usdaFdcId:string;grams:number}[];
 cookedWeightGrams:number;
 servings:{code:string;grams:number;isDefault?:boolean;name:Record<'KA'|'EN',string>}[];
}
