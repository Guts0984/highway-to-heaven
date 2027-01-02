import { type ConnectionSettings, ConnectionsModule } from '@hth/backend-core';
import { type DynamicModule, Module } from '@nestjs/common';
import { JobsModule, type JobsSettings } from './jobs/jobs.module.js';

@Module({})
export class AppModule {
  static create(settings: ConnectionSettings & JobsSettings): DynamicModule {
    return {
      module: AppModule,
      imports: [ConnectionsModule.connect(settings), JobsModule.create(settings)],
    };
  }
}
