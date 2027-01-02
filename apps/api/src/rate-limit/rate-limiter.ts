import { createHash } from 'node:crypto';
import { DomainError, REDIS, type Redis, withTimeout } from '@hth/backend-core';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { RateLimit } from './rate-limits.js';

const REDIS_TIMEOUT_MS = 500;

@Injectable()
export class RateLimiter {
  private readonly logger = new Logger('RateLimiter');

  constructor(@Inject(REDIS) private readonly redis: Redis) {}

  async countTry(limit: RateLimit, who: string) {
    const key = keyOf(limit, who);
    const results = await this.askRedisOrLetThrough(
      this.redis.multi().incr(key).expire(key, limit.seconds, 'NX').ttl(key).exec(),
    );
    if (!results) return;

    const [tries, , secondsLeft] = results.map(([, value]) => Number(value));
    if (tries !== undefined && tries > limit.times) {
      throw new DomainError('RATE_LIMITED', { retryAfterSeconds: secondsLeft });
    }
  }

  async reset(limit: RateLimit, who: string) {
    await this.askRedisOrLetThrough(this.redis.del(keyOf(limit, who)));
  }

  private async askRedisOrLetThrough<Answer>(answer: Promise<Answer>): Promise<Answer | undefined> {
    try {
      return await withTimeout(answer, REDIS_TIMEOUT_MS);
    } catch (error) {
      this.logger.warn(`Limits are off: ${error instanceof Error ? error.message : error}`);
      return undefined;
    }
  }
}

function keyOf(limit: RateLimit, who: string) {
  const hashedWho = createHash('sha256').update(who).digest('hex');
  return `rate-limit:${limit.name}:${hashedWho}`;
}
