import { type DynamicModule, Module } from '@nestjs/common';
import { EmailLogRepository } from './email-log.repository.js';
import { EMAIL_SENDER } from './email-sender.js';
import { SendEmailHandler } from './send-email.handler.js';
import { SmtpEmailSender } from './smtp-email-sender.js';

@Module({})
export class NotificationsModule {
  static create({ SMTP_URL }: { SMTP_URL: string }): DynamicModule {
    return {
      module: NotificationsModule,
      providers: [
        EmailLogRepository,
        SendEmailHandler,
        { provide: EMAIL_SENDER, useFactory: () => new SmtpEmailSender(SMTP_URL) },
      ],
      exports: [SendEmailHandler],
    };
  }
}
