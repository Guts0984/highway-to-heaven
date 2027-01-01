import { Logger } from '@nestjs/common';
import { DrizzleQueryError } from 'drizzle-orm';
import { afterEach, expect, it, vi } from 'vitest';
import { AppLogger } from '../../src/logger/app-logger.js';
import { safeStack } from '../../src/logger/safe-stack.js';
import { runWithTraceId } from '../../src/logger/trace.js';

afterEach(() => {
  vi.restoreAllMocks();
  Logger.overrideLogger(['log']);
});

function captureLogs() {
  const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  Logger.overrideLogger(new AppLogger({ json: true }));
  return () => write.mock.calls.map(([line]) => JSON.parse(String(line)));
}

it('writes one JSON line with the trace ID, also after an await', async () => {
  const logs = captureLogs();

  await runWithTraceId('trace-1', async () => {
    await Promise.resolve();
    new Logger('Test').log('Seats are held', { seats: 2 });
  });

  expect(logs()).toEqual([
    expect.objectContaining({
      level: 'log',
      context: 'Test',
      message: 'Seats are held',
      seats: 2,
      traceId: 'trace-1',
    }),
  ]);
});

it('shows the trace ID in the readable text too', () => {
  const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  Logger.overrideLogger(new AppLogger({ json: false }));

  runWithTraceId('trace-1', () => new Logger('Test').log('Seats are held'));

  expect(String(write.mock.calls[0]?.[0])).toMatch(/Test.*trace-1.*Seats are held/);
});

it('keeps the trace IDs of parallel work apart', async () => {
  const logs = captureLogs();
  const work = (name: string) =>
    runWithTraceId(name, async () => {
      await new Promise((resolve) => setTimeout(resolve, 1));
      new Logger('Test').log(name);
    });

  await Promise.all([work('first'), work('second')]);

  expect(logs().map(({ message, traceId }) => [message, traceId])).toEqual([
    ['first', 'first'],
    ['second', 'second'],
  ]);
});

it('hides the values of a failed query', () => {
  const error = new DrizzleQueryError(
    'insert into "user" values ($1)',
    ['anna@example.com'],
    new Error('duplicate key'),
  );

  expect(safeStack(error)).toContain('duplicate key');
  expect(safeStack(error)).not.toContain('anna@example.com');
});
