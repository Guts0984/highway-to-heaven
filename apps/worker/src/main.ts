import 'reflect-metadata';
import { AppLogger } from '@hth/backend-core';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { env } from './env.js';

const app = await NestFactory.createApplicationContext(AppModule.create(env), {
  logger: new AppLogger({ json: env.NODE_ENV === 'production' }),
});
app.enableShutdownHooks();
Logger.log('Worker is ready', 'Worker');
