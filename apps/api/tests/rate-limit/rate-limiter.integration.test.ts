import { createRedis } from '@hth/backend-core';
import { Logger } from '@nestjs/common';
import { afterAll, beforeEach, expect, inject, it } from 'vitest';
import { RateLimiter } from '../../src/rate-limit/rate-limiter.js';

const TWICE_A_MINUTE = { name: 'test', times: 2, seconds: 60 };
const redis = createRedis(inject('redisUrl'));
const firstCopy = new RateLimiter(redis);
const secondCopy = new RateLimiter(redis);

beforeEach(async () => {
  await redis.flushdb();
});
afterAll(() => redis.quit());

it('refuses the third try, also when it reaches the other api copy', async () => {
  await firstCopy.countTry(TWICE_A_MINUTE, 'anna');
  await firstCopy.countTry(TWICE_A_MINUTE, 'anna');

  await expect(secondCopy.countTry(TWICE_A_MINUTE, 'anna')).rejects.toMatchObject({
    code: 'RATE_LIMITED',
    details: { retryAfterSeconds: 60 },
  });
  await secondCopy.countTry(TWICE_A_MINUTE, 'maria');
});

it('does not wait longer after every refused try', async () => {
  await firstCopy.countTry(TWICE_A_MINUTE, 'anna');
  const [key] = await redis.keys('rate-limit:*');
  await redis.expire(key!, 10);

  await firstCopy.countTry(TWICE_A_MINUTE, 'anna');

  expect(await redis.ttl(key!)).toBeLessThanOrEqual(10);
});

it('starts again after a reset', async () => {
  await firstCopy.countTry(TWICE_A_MINUTE, 'anna');
  await firstCopy.countTry(TWICE_A_MINUTE, 'anna');
  await firstCopy.reset(TWICE_A_MINUTE, 'anna');

  await firstCopy.countTry(TWICE_A_MINUTE, 'anna');
});

it('keeps no email address in Redis', async () => {
  await firstCopy.countTry(TWICE_A_MINUTE, 'anna@example.com');

  expect((await redis.keys('*')).join()).not.toContain('anna');
});

it('lets everyone through when Redis is down', async () => {
  Logger.overrideLogger(false);
  const nowhere = createRedis('redis://127.0.0.1:1').on('error', () => {});
  const limiter = new RateLimiter(nowhere);

  for (let tries = 0; tries < 3; tries++) await limiter.countTry(TWICE_A_MINUTE, 'anna');

  nowhere.disconnect();
});
