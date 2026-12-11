import type { PoolClient } from 'pg';
import type { LocalFood } from './local.types';

export async function matchFoods(client: PoolClient, foods: LocalFood[]) {
  const { rows } = await client.query<{name: string; count: string}>(`
    SELECT t.name, COUNT(DISTINCT f.id)::text AS count
    FROM food_translations t JOIN foods f ON f.id=t."foodId"
    WHERE t.language='KA' AND t.name=ANY($1::text[])
      AND f."ownerId" IS NULL AND f.source::text <> 'LOCAL_REFERENCE'
    GROUP BY t.name`, [foods.map(f=>f.name)]);
  return new Map(rows.map(r=>[r.name, Number(r.count)]));
}
