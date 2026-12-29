import { env } from './env.js';
import { runMigrations } from './run-migrations.js';

await runMigrations(env.DATABASE_URL);
console.log('Migrations are up to date');
