import type { JobName, JobPayloads } from '@hth/contracts';
import type { Transaction } from '../database/database.js';
import { jobTable } from '../database/schema.js';
import { currentTraceId } from '../logger/trace.js';

export async function addJob<Name extends JobName>(
  transaction: Transaction,
  name: Name,
  payload: JobPayloads[Name],
) {
  await transaction.insert(jobTable).values({ name, payload, traceId: currentTraceId() });
}
