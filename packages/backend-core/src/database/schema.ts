import type { JobName, JobPayloads } from '@hth/contracts';
import { sql } from 'drizzle-orm';
import { index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

const newId = () =>
  uuid()
    .primaryKey()
    .default(sql`uuidv7()`);
const time = (name: string) => timestamp(name, { withTimezone: true });

export const jobTable = pgTable(
  'job',
  {
    id: newId(),
    name: text().$type<JobName>().notNull(),
    payload: jsonb().$type<JobPayloads[JobName]>(),
    traceId: text('trace_id'),
    createdAt: time('created_at').notNull().defaultNow(),
    sentAt: time('sent_at'),
    doneAt: time('done_at'),
  },
  (table) => [
    index('job_not_done')
      .on(table.createdAt)
      .where(sql`${table.doneAt} is null`),
  ],
);

export const emailLog = pgTable('email_log', {
  jobId: uuid('job_id').primaryKey(),
  template: text().notNull(),
  recipient: text().notNull(),
  sentAt: time('sent_at').notNull().defaultNow(),
});

export const auditLog = pgTable('audit_log', {
  id: newId(),
  actorId: uuid('actor_id').notNull(),
  action: text().notNull(),
  subjectType: text('subject_type').notNull(),
  subjectId: text('subject_id').notNull(),
  details: jsonb().$type<Record<string, unknown>>(),
  traceId: text('trace_id'),
  createdAt: time('created_at').notNull().defaultNow(),
});
