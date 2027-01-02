import type { JobName, JobPayloads } from '@hth/contracts';

export interface JobHandler<Name extends JobName = JobName> {
  readonly name: Name;
  handle(payload: JobPayloads[Name], jobId: string): Promise<void>;
}

export const JOB_HANDLERS = Symbol('JOB_HANDLERS');
