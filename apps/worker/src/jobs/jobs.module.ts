import { type DynamicModule, Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SendEmailHandler } from '../notifications/send-email.handler.js';
import { JOB_HANDLERS, type JobHandler } from './job-handler.js';
import { JobPicker } from './job-picker.js';
import { JobSender } from './job-sender.js';
import { JobRepository } from './job.repository.js';
import { REDIS_URL } from './redis-url.js';

export interface JobsSettings {
  REDIS_URL: string;
  SMTP_URL: string;
}

@Module({})
export class JobsModule {
  static create(settings: JobsSettings): DynamicModule {
    return {
      module: JobsModule,
      imports: [NotificationsModule.create(settings)],
      providers: [
        JobRepository,
        JobSender,
        JobPicker,
        { provide: REDIS_URL, useValue: settings.REDIS_URL },
        {
          provide: JOB_HANDLERS,
          useFactory: (...handlers: JobHandler[]) => handlers,
          inject: [SendEmailHandler],
        },
      ],
    };
  }
}
