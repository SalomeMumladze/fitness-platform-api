import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { georgianFoods } from './data';
import { calculateNutrition, resolveIngredients } from './georgian.calculator';
import { GEORGIAN_CATEGORY_SLUG } from './georgian.constants';
export async function importGeorgianFoods(client: PoolClient, dryRun=false) {
 if(georgianFoods.length!==150 || new Set(georgianFoods.map(f=>f.code)).size!==150) throw new Error('Expected 150 unique recipes');
 const {rows:[category]}=await client.query<{id:string}>('SELECT id FROM food_categories WHERE slug=$1 AND "isActive"=true',[GEORGIAN_CATEGORY_SLUG]);
 if(!category) throw new Error('Active Georgian category not found');
 const lookup=await resolveIngredients(client,georgianFoods);
 for(const food of georgianFoods){
  const n=await calculateNutrition(client,food,lookup);
  if([n.calories,n.protein,n.carbohydrates,n.fat].some(v=>v===null)) throw new Error(`Missing macros: ${food.code}`);
  if(dryRun){console.log(food.code,n.calories?.toFixed(1));continue;}
  const {rows:[record]}=await client.query<{id:string}>(`INSERT INTO foods (id,"categoryId",slug,source,"externalId","dataType",preparation,calories,protein,carbohydrates,fat,fiber,sugar,"isVerified","isActive","importedAt","createdAt","updatedAt") VALUES ($1,$2,$3,'GEORGIAN',$4,'OTHER','UNKNOWN',$5,$6,$7,$8,$9,$10,false,true,NOW(),NOW(),NOW()) ON CONFLICT(source,"externalId") DO UPDATE SET calories=EXCLUDED.calories,protein=EXCLUDED.protein,carbohydrates=EXCLUDED.carbohydrates,fat=EXCLUDED.fat,fiber=EXCLUDED.fiber,sugar=EXCLUDED.sugar,"isVerified"=false,"updatedAt"=NOW() RETURNING id`,[randomUUID(),category.id,`georgian-${food.code}`,food.code,n.calories,n.protein,n.carbohydrates,n.fat,n.fiber,n.sugar]);
  for(const language of ['KA','EN'] as const){const t=food.translations[language]; await client.query(`INSERT INTO food_translations (id,"foodId",language,name,description,ingredients,aliases,source,status) VALUES ($1,$2,$3,$4,$5,$6,$7,'MANUAL','TRANSLATED') ON CONFLICT("foodId",language) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,ingredients=EXCLUDED.ingredients,aliases=EXCLUDED.aliases`,[randomUUID(),record.id,language,t.name,t.description,t.ingredients,t.aliases??[]]);}
  await client.query('DELETE FROM food_nutrients WHERE "foodId"=$1',[record.id]);
  for(const v of n.nutrients) await client.query('INSERT INTO food_nutrients (id,"foodId","nutrientId",amount) VALUES ($1,$2,$3,$4)',[randomUUID(),record.id,v.nutrientId,v.amount]);
  await client.query('UPDATE food_servings SET "isDefault"=false WHERE "foodId"=$1',[record.id]);
  for(const s of food.servings){const {rows:[serving]}=await client.query<{id:string}>(`INSERT INTO food_servings (id,"foodId",code,grams,"isDefault") VALUES ($1,$2,$3,$4,$5) ON CONFLICT("foodId",code) DO UPDATE SET grams=EXCLUDED.grams,"isDefault"=EXCLUDED."isDefault" RETURNING id`,[randomUUID(),record.id,s.code,s.grams,s.isDefault??false]);for(const language of ['KA','EN'] as const) await client.query(`INSERT INTO food_serving_translations (id,"servingId",language,name) VALUES ($1,$2,$3,$4) ON CONFLICT("servingId",language) DO UPDATE SET name=EXCLUDED.name`,[randomUUID(),serving.id,language,s.name[language]]);}
  console.log(`Imported ${food.code}`);
 }
 console.log(`${dryRun?'Validated':'Imported'} ${georgianFoods.length} recipes`);
}
