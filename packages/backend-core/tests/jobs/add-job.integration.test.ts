import { afterAll, beforeEach, expect, inject, it } from 'vitest';
import { createDatabase } from '../../src/database/database.js';
import { jobTable } from '../../src/database/schema.js';
import { runWithTraceId } from '../../src/logger/trace.js';
import { addJob } from '../../src/jobs/add-job.js';

const { db, close } = createDatabase(inject('databaseUrl'));
const email = {
  to: 'anna@example.com',
  language: 'en',
  template: 'verify-email',
  link: 'https://example.com',
} as const;

beforeEach(async () => {
  await db.delete(jobTable);
});
afterAll(() => close());

it('saves the job with the trace ID of the request', async () => {
  await runWithTraceId('trace-1', () =>
    db.transaction((transaction) => addJob(transaction, 'send-email', email)),
  );

  expect(await db.select().from(jobTable)).toEqual([
    expect.objectContaining({
      name: 'send-email',
      payload: email,
      traceId: 'trace-1',
      sentAt: null,
      doneAt: null,
    }),
  ]);
});

it('saves no job when the change itself fails', async () => {
  const change = db.transaction(async (transaction) => {
    await addJob(transaction, 'send-email', email);
    throw new Error('the seats are gone');
  });

  await expect(change).rejects.toThrow('the seats are gone');
  expect(await db.select().from(jobTable)).toEqual([]);
});
