import {
  and,
  asc,
  DATABASE,
  type Database,
  eq,
  inArray,
  isNull,
  lt,
  or,
  jobTable,
  sql,
} from '@hth/backend-core';
import type { JobName } from '@hth/contracts';
import { Inject, Injectable } from '@nestjs/common';

const RESEND_AFTER_MINUTES = 5;
const BATCH_SIZE = 100;

export interface WaitingJob {
  id: string;
  name: JobName;
}

@Injectable()
export class JobRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async sendWaiting(send: (jobs: WaitingJob[]) => Promise<unknown>) {
    await this.db.transaction(async (transaction) => {
      const longAgo = sql`now() - make_interval(mins => ${RESEND_AFTER_MINUTES})`;
      const jobs = await transaction
        .select({ id: jobTable.id, name: jobTable.name })
        .from(jobTable)
        .where(
          and(isNull(jobTable.doneAt), or(isNull(jobTable.sentAt), lt(jobTable.sentAt, longAgo))),
        )
        .orderBy(asc(jobTable.createdAt))
        .limit(BATCH_SIZE)
        // During a deploy two workers can run for a moment.
        .for('update', { skipLocked: true });
      if (jobs.length === 0) return;

      await send(jobs);
      const ids = jobs.map(({ id }) => id);
      await transaction
        .update(jobTable)
        .set({ sentAt: sql`now()` })
        .where(inArray(jobTable.id, ids));
    });
  }

  async findNotDone(id: string) {
    const [job] = await this.db
      .select()
      .from(jobTable)
      .where(and(eq(jobTable.id, id), isNull(jobTable.doneAt)));
    return job;
  }

  async markDone(id: string) {
    await this.db
      .update(jobTable)
      .set({ doneAt: sql`now()`, payload: null })
      .where(eq(jobTable.id, id));
  }
}
