import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { runWithTraceId } from '@hth/backend-core';
import { Logger } from '@nestjs/common';

export const TRACE_ID_HEADER = 'X-Trace-Id';
const HEALTH_PATH = '/health';

const logger = new Logger('Http');

export function traceRequest(request: IncomingMessage, response: ServerResponse, next: () => void) {
  const traceId = randomUUID();
  const startedAt = performance.now();
  const { method } = request;
  // Without the part after "?", which can hold personal data.
  const path = request.url?.split('?')[0];

  response.setHeader(TRACE_ID_HEADER, traceId);
  response.on('finish', () => {
    const status = response.statusCode;
    // Docker asks every few seconds.
    if (path === HEALTH_PATH && status === 200) return;

    const milliseconds = Math.round(performance.now() - startedAt);
    runWithTraceId(traceId, () => {
      logger.log(`${method} ${path} ${status}`, { method, path, status, milliseconds });
    });
  });

  runWithTraceId(traceId, next);
}
