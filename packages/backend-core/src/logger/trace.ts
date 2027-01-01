import { AsyncLocalStorage } from 'node:async_hooks';

const traces = new AsyncLocalStorage<string>();

/** Everything that `work` does, also after an await, is logged with this trace ID. */
export function runWithTraceId<Result>(traceId: string, work: () => Result): Result {
  return traces.run(traceId, work);
}

export function currentTraceId(): string | undefined {
  return traces.getStore();
}
