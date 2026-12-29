import { Module } from '@nestjs/common';
import { RedisConnection } from './redis-connection.js';

@Module({ providers: [RedisConnection] })
export class AppModule {}
