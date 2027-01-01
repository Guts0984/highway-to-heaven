import { type ConnectionSettings, ConnectionsModule } from '@hth/backend-core';
import { type DynamicModule, Module } from '@nestjs/common';

@Module({})
export class AppModule {
  static create(settings: ConnectionSettings): DynamicModule {
    return { module: AppModule, imports: [ConnectionsModule.connect(settings)] };
  }
}
