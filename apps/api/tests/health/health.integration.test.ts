import type { ConnectionSettings } from '@hth/backend-core';
import { Test } from '@nestjs/testing';
import { expect, inject, it } from 'vitest';
import { AppModule } from '../../src/app.module.js';

const NOTHING_LISTENS_HERE = '127.0.0.1:1';
const settings = { DATABASE_URL: inject('databaseUrl'), REDIS_URL: inject('redisUrl') };

async function askHealth(connections: ConnectionSettings) {
  const module = await Test.createTestingModule({
    imports: [AppModule.create(connections)],
  }).compile();
  const app = module.createNestApplication({ logger: false });
  await app.listen(0, '127.0.0.1');
  try {
    const response = await fetch(`${await app.getUrl()}/health`);
    return { status: response.status, body: await response.json() };
  } finally {
    await app.close();
  }
}

it('is ok when Postgres and Redis answer', async () => {
  expect(await askHealth(settings)).toEqual({
    status: 200,
    body: { status: 'ok', postgres: 'ok', redis: 'ok' },
  });
});

it('says that Redis is down', async () => {
  const REDIS_URL = `redis://${NOTHING_LISTENS_HERE}`;

  expect(await askHealth({ ...settings, REDIS_URL })).toEqual({
    status: 503,
    body: { status: 'down', postgres: 'ok', redis: 'down' },
  });
});

it('says that Postgres is down', async () => {
  const DATABASE_URL = `postgres://${NOTHING_LISTENS_HERE}/hth`;

  expect(await askHealth({ ...settings, DATABASE_URL })).toEqual({
    status: 503,
    body: { status: 'down', postgres: 'down', redis: 'ok' },
  });
});
