import { type ConnectionSettings, ConnectionsModule } from '@hth/backend-core';
import { type DynamicModule, Module } from '@nestjs/common';
import { HealthModule } from './health/health.module.js';
import { RateLimitModule } from './rate-limit/rate-limit.module.js';

@Module({})
export class AppModule {
  static create(settings: ConnectionSettings): DynamicModule {
    return {
      module: AppModule,
      imports: [ConnectionsModule.connect(settings), RateLimitModule, HealthModule],
    };
  }
}
