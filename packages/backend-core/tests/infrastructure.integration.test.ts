import { sql } from 'drizzle-orm';
import { afterAll, describe, expect, inject, it } from 'vitest';
import { createDatabase } from '../src/database/database.js';
import { createRedis } from '../src/redis/redis.js';

const { db, close } = createDatabase(inject('databaseUrl'));
const redis = createRedis(inject('redisUrl'));

afterAll(async () => {
  await close();
  await redis.quit();
});

describe('test infrastructure', () => {
  it('uses the test database, never the development one', async () => {
    const { rows } = await db.execute(sql`select current_database() as name`);
    expect(rows).toEqual([{ name: 'hth_test' }]);
  });

  it('has migrations applied', async () => {
    const { rows } = await db.execute(
      sql`select to_regclass('drizzle.__drizzle_migrations') is not null as applied`,
    );
    expect(rows).toEqual([{ applied: true }]);
  });

  it('reaches Redis', async () => {
    await redis.set('greeting', 'hello');
    expect(await redis.get('greeting')).toBe('hello');
  });
});
