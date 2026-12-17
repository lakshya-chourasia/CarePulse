import { drizzle } from 'drizzle-orm/node-postgres';
import supabaseCA from './supabase-ca.ts';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const rawDbUrl = process.env['DATABASE_URL']
      ?.trim()
      .replace(/^(['"])(.*)\1$/, '$2');

    let parsedUrl: URL | undefined;
    if (rawDbUrl) {
      try {
        parsedUrl = new URL(rawDbUrl);
      } catch {
        parsedUrl = undefined;
      }
    }

    const pooled =
      parsedUrl?.hostname.endsWith('.pooler.supabase.com') ??
      Boolean(rawDbUrl && rawDbUrl.includes('.pooler.supabase.com'));

    // pg's sslmode parameter replaces the explicit CA options.
    if (pooled && parsedUrl) {
      parsedUrl.searchParams.delete('sslmode');
    }

    const connectionString = parsedUrl
      ? parsedUrl.href
      : pooled && rawDbUrl
        ? rawDbUrl.replace(/([?&])sslmode=[^&]*&?/g, '$1').replace(/[?&]$/, '')
        : rawDbUrl || undefined;

    const poolConfig = connectionString
      ? {
          connectionString,
          ...(pooled ? { ssl: { ca: supabaseCA, rejectUnauthorized: true } } : {}),
        }
      : {
          host: process.env['SQL_HOST'],
          user: process.env['SQL_USER'],
          password: process.env['SQL_PASSWORD'],
          database: process.env['SQL_DB_NAME'],
        };

    global._postgresPool = new Pool({
      ...poolConfig,
      max: process.env['VERCEL'] ? 2 : 10,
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
