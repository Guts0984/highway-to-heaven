import type { Email } from '@hth/contracts';
import { Inject, Injectable } from '@nestjs/common';
import type { JobHandler } from '../jobs/job-handler.js';
import { EmailLogRepository } from './email-log.repository.js';
import { EMAIL_SENDER, type EmailSender } from './email-sender.js';
import { writeEmail } from './email-texts.js';

@Injectable()
export class SendEmailHandler implements JobHandler<'send-email'> {
  readonly name = 'send-email';

  constructor(
    private readonly emailLog: EmailLogRepository,
    @Inject(EMAIL_SENDER) private readonly sender: EmailSender,
  ) {}

  async handle(email: Email, jobId: string) {
    await this.emailLog.sendOnce(jobId, email, () =>
      this.sender.send({ to: email.to, ...writeEmail(email) }),
    );
  }
}
