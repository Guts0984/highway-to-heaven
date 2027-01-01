import 'reflect-metadata';
import { AppLogger } from '@hth/backend-core';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { env } from './env.js';
import { configureHttp } from './configure-http.js';

const app = await NestFactory.create(AppModule.create(env), {
  logger: new AppLogger({ json: env.NODE_ENV === 'production' }),
});
configureHttp(app);
app.enableShutdownHooks();
await app.listen(env.PORT);
