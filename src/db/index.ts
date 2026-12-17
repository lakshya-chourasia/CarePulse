import { drizzle } from 'drizzle-orm/node-postgres';
import supabaseCA from './supabase-ca.ts';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const url = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : undefined;
    const pooled = url?.hostname.endsWith('.pooler.supabase.com');
    // pg's sslmode parameter replaces the explicit CA options.
    if (pooled) url?.searchParams.delete('sslmode');
    global._postgresPool = new Pool({
      host: process.env['SQL_HOST'],
      user: process.env['SQL_USER'],
      password: process.env['SQL_PASSWORD'],
      database: process.env['SQL_DB_NAME'],
      connectionString: url?.href,
      ...(pooled ? { ssl: { ca: supabaseCA, rejectUnauthorized: true } } : {}),
      max: process.env.VERCEL ? 2 : 10,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
