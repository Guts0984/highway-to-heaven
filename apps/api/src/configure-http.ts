import type { INestApplication } from '@nestjs/common';
import { ErrorHandler } from './error/error-handler.js';
import { traceRequest } from './middleware/trace-request.js';

export function configureHttp(app: INestApplication) {
  app.use(traceRequest);
  app.useGlobalFilters(new ErrorHandler());
}
