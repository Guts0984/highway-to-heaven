import {
  addJob,
  createDatabase,
  createRedis,
  currentTraceId,
  jobTable,
  runWithTraceId,
  sql,
} from '@hth/backend-core';
import { type Email, JOB_QUEUE } from '@hth/contracts';
import { Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import { afterAll, afterEach, beforeEach, expect, inject, it, vi } from 'vitest';
import type { JobHandler } from '../../src/jobs/job-handler.js';
import { JobPicker } from '../../src/jobs/job-picker.js';
import { JobSender } from '../../src/jobs/job-sender.js';
import { JobRepository } from '../../src/jobs/job.repository.js';

const email: Email = {
  to: 'anna@example.com',
  language: 'en',
  template: 'verify-email',
  link: 'https://example.com/verify?token=secret',
};
const redisUrl = inject('redisUrl');
const { db, close } = createDatabase(inject('databaseUrl'));
const redis = createRedis(redisUrl);
const queue = new Queue(JOB_QUEUE, { connection: { url: redisUrl } });
const repository = new JobRepository(db);
const handle = vi.fn<JobHandler<'send-email'>['handle']>();

let sender: JobSender;
let picker: JobPicker;

beforeEach(async () => {
  Logger.overrideLogger(false);
  handle.mockReset();
  await db.delete(jobTable);
  await redis.flushdb();
  sender = new JobSender(repository, redisUrl);
  picker = new JobPicker(repository, [{ name: 'send-email', handle }], redisUrl);
});
afterEach(async () => {
  await picker.onModuleDestroy();
  await sender.onModuleDestroy();
});
afterAll(async () => {
  await queue.close();
  await redis.quit();
  await close();
});

const saveJob = () => db.transaction((transaction) => addJob(transaction, 'send-email', email));
const pretendSentLongAgo = () =>
  db.update(jobTable).set({ sentAt: sql`now() - interval '6 minutes'` });
const savedJob = async () => (await db.select().from(jobTable))[0]!;
const waitUntilDone = () =>
  vi.waitFor(async () => expect((await savedJob()).doneAt).not.toBeNull(), 5000);

it('runs a saved job by itself, with the trace ID of the request', async () => {
  let traceId: string | undefined;
  handle.mockImplementation(async () => {
    traceId = currentTraceId();
  });
  sender.onApplicationBootstrap();
  picker.onApplicationBootstrap();

  await runWithTraceId('trace-1', saveJob);
  await waitUntilDone();

  expect(handle).toHaveBeenCalledExactlyOnceWith(email, (await savedJob()).id);
  expect(traceId).toBe('trace-1');
});

it('still runs a waiting job after Redis was wiped', async () => {
  await saveJob();
  await sender.sendWaiting();
  await redis.flushdb();
  await pretendSentLongAgo();

  await sender.sendWaiting();
  picker.onApplicationBootstrap();

  await waitUntilDone();
  expect(handle).toHaveBeenCalledTimes(1);
});

it('does not send a job again within 5 minutes', async () => {
  await saveJob();
  await sender.sendWaiting();
  await redis.flushdb();

  await sender.sendWaiting();

  expect(await queue.getJobCountByTypes('waiting')).toBe(0);
});

it('does not duplicate a job that Redis still has', async () => {
  await saveJob();
  await sender.sendWaiting();
  await pretendSentLongAgo();
  await sender.sendWaiting();

  expect(await queue.getJobCountByTypes('waiting')).toBe(1);
});

it('does nothing for a job that is already done', async () => {
  await saveJob();
  const { id } = await savedJob();

  await picker.process(id);
  await picker.process(id);

  expect(handle).toHaveBeenCalledTimes(1);
});

it('keeps the job unsent while Redis is down', async () => {
  await saveJob();
  const send = repository.sendWaiting(async () => {
    throw new Error('Redis is down');
  });

  await expect(send).rejects.toThrow('Redis is down');
  expect((await savedJob()).sentAt).toBeNull();
});

it('keeps the payload out of Redis, and erases it when the job is done', async () => {
  await saveJob();
  await sender.sendWaiting();
  const { id } = await savedJob();

  expect((await queue.getJob(id))?.data).toEqual({});
  await picker.process(id);
  expect((await savedJob()).payload).toBeNull();
});

it('tries a failed job again later', async () => {
  handle.mockRejectedValue(new Error('no answer'));
  await saveJob();
  await sender.sendWaiting();
  picker.onApplicationBootstrap();

  const { id } = await savedJob();
  await vi.waitFor(async () => expect(await queue.getJobState(id)).toBe('delayed'), 5000);
  const job = await queue.getJob(id);
  expect(job?.opts.attempts).toBe(5);
  expect(job?.failedReason).toContain('no answer');
  expect((await savedJob()).doneAt).toBeNull();
});
