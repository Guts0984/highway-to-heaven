import type { TestProject } from 'vitest/node';
import { runMigrations } from '../packages/backend-core/src/database/run-migrations.js';

// Fixed addresses from compose.test.yaml, so no setting can point tests at another database.
const TEST_DATABASE_URL = 'postgres://hth_test:hth_test@127.0.0.1:55432/hth_test';
const TEST_REDIS_URL = 'redis://127.0.0.1:56379';

export default async function setup(project: TestProject) {
  await runMigrations(TEST_DATABASE_URL);
  project.provide('databaseUrl', TEST_DATABASE_URL);
  project.provide('redisUrl', TEST_REDIS_URL);
}

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string;
    redisUrl: string;
  }
}
