import { ConsoleLogger } from '@nestjs/common';
import { currentTraceId } from './trace.js';

type JsonLogOptions = Parameters<ConsoleLogger['getJsonLogObject']>[1];

/** Nest's logger, with the trace ID on every line. */
export class AppLogger extends ConsoleLogger {
  constructor({ json }: { json: boolean }) {
    super({ json, flattenParams: true });
  }

  protected override getJsonLogObject(message: unknown, options: JsonLogOptions) {
    return { ...super.getJsonLogObject(message, options), traceId: currentTraceId() };
  }

  protected override formatContext(context: string) {
    const traceId = currentTraceId();
    return super.formatContext(context) + (traceId ? `[${traceId}] ` : '');
  }
}
