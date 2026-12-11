import type { PoolClient } from 'pg';
import type { GeorgianFood } from './georgian.types';

type Ingredient = { id: string; calories: number | null; protein: number | null; carbohydrates: number | null; fat: number | null; fiber: number | null; sugar: number | null };
const keys = ['calories','protein','carbohydrates','fat','fiber','sugar'] as const;
export async function resolveIngredients(client: PoolClient, foods: GeorgianFood[]) {
 const result = new Map<string, Ingredient>();
 const missing: string[] = [];
 for (const ref of new Set(foods.flatMap(f => f.ingredients.map(i => i.usdaFdcId)))) {
  const byName = ref.startsWith('@');
  const {rows} = await client.query<Ingredient>(`SELECT f.id, f.calories, f.protein, f.carbohydrates, f.fat, f.fiber, f.sugar FROM foods f JOIN food_translations t ON t."foodId"=f.id AND t.language='EN' WHERE f.source='USDA' AND f."dataType"='SR_LEGACY' AND ${byName ? 'lower(t.name)=lower($1)' : 'f."externalId"=$1'} ORDER BY f.id LIMIT 2`, [byName ? ref.slice(1) : ref]);
  if (rows.length !== 1 || keys.slice(0,4).some(k => rows[0][k] === null || !Number.isFinite(rows[0][k]))) missing.push(ref); else result.set(ref, rows[0]);
 }
 if (missing.length) throw new Error('Missing, ambiguous or incomplete USDA ingredients:\n'+missing.join('\n'));
 return result;
}
export async function calculateNutrition(client: PoolClient, food: GeorgianFood, lookup: Map<string,Ingredient>) {
 const weights = new Map<string,number>();
 const total = Object.fromEntries(keys.map(k=>[k,0])) as Record<typeof keys[number],number|null>;
 if (!Number.isFinite(food.cookedWeightGrams) || food.cookedWeightGrams<=0 || !food.ingredients.length) throw new Error(`Invalid yield: ${food.code}`);
 for (const item of food.ingredients) {
  const f=lookup.get(item.usdaFdcId); if (!f || !Number.isFinite(item.grams) || item.grams<=0) throw new Error(`Invalid ingredient: ${food.code}`);
  weights.set(f.id,(weights.get(f.id)??0)+item.grams);
  for (const k of keys) { const v=f[k]; const prev=total[k]; total[k]=v===null || prev===null || !Number.isFinite(v) || v<0 ? null : prev+v*item.grams/food.cookedWeightGrams; }
 }
 const {rows}=await client.query<{foodId:string;nutrientId:string;amount:number;code:string;unit:string}>(`SELECT fn."foodId",fn."nutrientId",fn.amount,n.code,n.unit::text FROM food_nutrients fn JOIN nutrients n ON n.id=fn."nutrientId" WHERE fn."foodId"=ANY($1::uuid[])`,[[...weights.keys()]]);
 const sums=new Map<string,{nutrientId:string;amount:number;seen:Set<string>}>();
 for(const r of rows) { if (!['KCAL','KJ','G','MG','MCG','IU','MCG_RE','MG_ATE','MG_GAE'].includes(r.unit) || !Number.isFinite(r.amount) || r.amount<0) continue; const s=sums.get(r.nutrientId)??{nutrientId:r.nutrientId,amount:0,seen:new Set<string>()}; s.amount+=r.amount*weights.get(r.foodId)!/food.cookedWeightGrams; s.seen.add(r.foodId); sums.set(r.nutrientId,s); }
 return {...total,nutrients:[...sums.values()].filter(s=>s.seen.size===weights.size).map(({nutrientId,amount})=>({nutrientId,amount}))};
}
