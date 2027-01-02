import type { Email } from './emails.js';

export const JOB_QUEUE = 'jobs';

export interface JobPayloads {
  'send-email': Email;
}

export type JobName = keyof JobPayloads;
