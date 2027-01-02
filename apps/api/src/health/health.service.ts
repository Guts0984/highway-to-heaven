import { DATABASE, type Database, REDIS, type Redis, withTimeout } from '@hth/backend-core';
import { Inject, Injectable } from '@nestjs/common';

const CHECK_TIMEOUT_MS = 2000;

type Status = 'ok' | 'down';

export interface Health {
  status: Status;
  postgres: Status;
  redis: Status;
}

@Injectable()
export class HealthService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  async check(): Promise<Health> {
    const [postgres, redis] = await Promise.all([
      askIfAlive(this.db.execute('select 1')),
      askIfAlive(this.redis.ping()),
    ]);
    return { status: postgres === 'ok' && redis === 'ok' ? 'ok' : 'down', postgres, redis };
  }
}

async function askIfAlive(answer: Promise<unknown>): Promise<Status> {
  try {
    await withTimeout(answer, CHECK_TIMEOUT_MS);
    return 'ok';
  } catch {
    return 'down';
  }
}
