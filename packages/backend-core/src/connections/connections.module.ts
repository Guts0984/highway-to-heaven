import {
  type DynamicModule,
  Inject,
  Logger,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import type { Redis } from 'ioredis';
import { createDatabase, type DatabaseConnection } from '../database/database.js';
import { createRedis } from '../redis/redis.js';

export const DATABASE = Symbol('DATABASE');
export const REDIS = Symbol('REDIS');
const DATABASE_CONNECTION = Symbol('DATABASE_CONNECTION');

export interface ConnectionSettings {
  DATABASE_URL: string;
  REDIS_URL: string;
}

const logger = new Logger('Connections');

@Module({})
export class ConnectionsModule implements OnApplicationShutdown {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly database: DatabaseConnection,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  static connect({ DATABASE_URL, REDIS_URL }: ConnectionSettings): DynamicModule {
    return {
      module: ConnectionsModule,
      global: true,
      providers: [
        {
          provide: DATABASE_CONNECTION,
          useFactory: () =>
            createDatabase(DATABASE_URL, (error) => logger.error(`Postgres: ${error.message}`)),
        },
        {
          provide: DATABASE,
          useFactory: ({ db }: DatabaseConnection) => db,
          inject: [DATABASE_CONNECTION],
        },
        {
          provide: REDIS,
          useFactory: () =>
            createRedis(REDIS_URL).on('error', (error) => logger.error(`Redis: ${error.message}`)),
        },
      ],
      exports: [DATABASE, REDIS],
    };
  }

  async onApplicationShutdown() {
    // Not quit(): it waits for an answer, which never comes if Redis is down.
    this.redis.disconnect();
    await this.database.close();
  }
}
