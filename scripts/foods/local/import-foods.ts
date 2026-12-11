import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { PoolClient } from 'pg';
import type { LocalFood } from './local.types';
import { SOURCE_URL, DESCRIPTION } from './local.constants';
import { matchFoods } from './match-foods';

export async function importLocalFoods(client: PoolClient, dryRun: boolean) {
  const dir = resolve(process.cwd(), 'scripts/foods/local');
  const foods = JSON.parse(readFileSync(resolve(dir,'data/foods.json'),'utf8')) as LocalFood[];
  if (foods.length !== 466 || new Set(foods.map(f=>f.code)).size !== foods.length) throw new Error('Invalid dataset');
  const matches = await matchFoods(client, foods);
  const report = foods.map(f=>({...f, matches:matches.get(f.name)??0, approved:false, englishName:''}));
  if (dryRun) {
    const path=resolve(dir,'review.json');
    // Do not overwrite a user's reviewed file.
    writeFileSync(path, JSON.stringify(report,null,2)+'\n', {flag:'wx'});
    console.log(`Total: ${foods.length}; exact KA matches: ${report.filter(f=>f.matches>0).length}; unmatched: ${report.filter(f=>!f.matches).length}`);
    console.log(`Review ${path}; approve only genuinely new foods and supply English names.`);
    return;
  }
  const reviewed = JSON.parse(readFileSync(resolve(dir,'review.json'),'utf8')) as Array<{code:string;approved:boolean;englishName:string}>;
  const approvals = new Map(reviewed.filter(r=>r.approved===true).map(r=>[r.code,r.englishName?.trim()]));
  const {rows: categories} = await client.query<{id:string;slug:string}>('SELECT id,slug FROM food_categories WHERE "isActive"=true');
  const categoryIds = new Map(categories.map(c=>[c.slug,c.id]));
  const {rows:[energy]}=await client.query<{id:string}>("SELECT id FROM nutrients WHERE code='energy'");
  if (!energy) throw new Error('Energy nutrient not found');
  let imported=0;
  for (const f of foods) {
    if (!approvals.has(f.code) || matches.has(f.name)) continue;
    const en=approvals.get(f.code);
    if (!en) throw new Error(`Missing English name: ${f.name}`);
    const categoryId=categoryIds.get(f.category);
    if (!categoryId || !Number.isFinite(f.calories) || f.calories<0 || f.calories>900) throw new Error(`Invalid food: ${f.name}`);
    const {rows:[record]}=await client.query<{id:string}>(`INSERT INTO foods (id,"categoryId",slug,source,"externalId","dataType",preparation,calories,"sourceUrl","isVerified","isActive","importedAt","createdAt","updatedAt") VALUES ($1,$2,$3,'LOCAL_REFERENCE',$4,'OTHER','UNKNOWN',$5,$6,false,true,NOW(),NOW(),NOW()) ON CONFLICT(source,"externalId") DO NOTHING RETURNING id`,[randomUUID(),categoryId,`local-${f.code}`,f.code,f.calories,SOURCE_URL]);
    if (!record) continue;
    for(const [language,name,description] of [['KA',f.name,DESCRIPTION],['EN',en,'Estimated source calories per 100 g; other nutrients unknown.']]) {
      await client.query(`INSERT INTO food_translations (id,"foodId",language,name,description,aliases,source,status) VALUES ($1,$2,$3,$4,$5,ARRAY[]::text[],'MANUAL','TRANSLATED')`,[randomUUID(),record.id,language,name,description]);
    }
    await client.query('INSERT INTO food_nutrients (id,"foodId","nutrientId",amount) VALUES ($1,$2,$3,$4)',[randomUUID(),record.id,energy.id,f.calories]);
    imported++;
  }
  console.log(`Imported ${imported} new local foods`);
}
