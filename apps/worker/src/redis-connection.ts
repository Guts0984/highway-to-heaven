import { createRedis } from '@hth/backend-core';
import { Injectable, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { env } from './env.js';

@Injectable()
export class RedisConnection implements OnModuleInit, OnApplicationShutdown {
  private readonly redis = createRedis(env.REDIS_URL);

  async onModuleInit() {
    await this.redis.ping();
  }

  async onApplicationShutdown() {
    await this.redis.quit();
  }
}
