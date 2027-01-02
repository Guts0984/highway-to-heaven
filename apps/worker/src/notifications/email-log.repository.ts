import { DATABASE, type Database, emailLog } from '@hth/backend-core';
import type { Email } from '@hth/contracts';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class EmailLogRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async sendOnce(jobId: string, { template, to }: Email, send: () => Promise<void>) {
    await this.db.transaction(async (transaction) => {
      // A second run at the same moment waits here until the first one has sent its email.
      const added = await transaction
        .insert(emailLog)
        .values({ jobId, template, recipient: to })
        .onConflictDoNothing()
        .returning({ jobId: emailLog.jobId });
      if (added.length > 0) await send();
    });
  }
}
