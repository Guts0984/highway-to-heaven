import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.js';

export function createDatabase(
  url: string,
  onConnectionLost: (error: Error) => void = console.error,
) {
  const pool = new Pool({ connectionString: url });
  // Without a listener, a restart of Postgres would crash the whole process.
  pool.on('error', onConnectionLost);
  return { db: drizzle(pool, { schema }), close: () => pool.end() };
}

export type DatabaseConnection = ReturnType<typeof createDatabase>;
export type Database = DatabaseConnection['db'];
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
