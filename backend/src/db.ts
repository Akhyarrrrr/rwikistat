import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { env } from './env.ts';
import * as schema from './schema.ts';

export const pool = new pg.Pool({ connectionString: env.databaseUrl });
export const db = drizzle({ client: pool, schema });

export function migrateDb() {
  return migrate(db, { migrationsFolder: fileURLToPath(new URL('../drizzle', import.meta.url)) });
}
