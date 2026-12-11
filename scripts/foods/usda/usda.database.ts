import 'dotenv/config';
import { Pool, type PoolClient } from 'pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not configured.');
}

export const pool = new Pool({
  connectionString,
  max: 4,
  connectionTimeoutMillis: 10_000,
  idleTimeoutMillis: 30_000,
  statement_timeout: 0,
  application_name: 'usda-food-import',
});

pool.on('error', (error) => {
  console.error('[USDA] Database pool error:', error);
});

export async function connectDatabase(): Promise<void> {
  const result = await pool.query(`
    SELECT current_database() AS database
  `);

  console.log(`[USDA] Connected to database: ${result.rows[0].database}`);
}

export async function withTransaction<T>(
  callback: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await callback(client);

    await client.query('COMMIT');

    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function disconnectDatabase(): Promise<void> {
  await pool.end();

  console.log('[USDA] Database connection closed.');
}
