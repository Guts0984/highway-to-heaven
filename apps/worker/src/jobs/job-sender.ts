import { safeStack, withTimeout } from '@hth/backend-core';
import { JOB_QUEUE } from '@hth/contracts';
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { Queue } from 'bullmq';
import { JobRepository, type WaitingJob } from './job.repository.js';
import { REDIS_URL } from './redis-url.js';

const SEND_EVERY_MS = 1000;
const REDIS_TIMEOUT_MS = 5000;
const ATTEMPTS = 5;
const FIRST_RETRY_AFTER_MS = 5000;
const alreadyLoggedByConnectionsModule = () => {};

@Injectable()
export class JobSender implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger('JobSender');
  private readonly queue: Queue;
  private timer?: NodeJS.Timeout;
  private running: Promise<void> = Promise.resolve();
  private stopped = false;
  private failureReported = false;

  constructor(
    private readonly jobs: JobRepository,
    @Inject(REDIS_URL) redisUrl: string,
  ) {
    this.queue = new Queue(JOB_QUEUE, {
      connection: { url: redisUrl },
      defaultJobOptions: {
        attempts: ATTEMPTS,
        backoff: { type: 'exponential', delay: FIRST_RETRY_AFTER_MS },
        removeOnComplete: true,
      },
    });
    this.queue.on('error', alreadyLoggedByConnectionsModule);
  }

  onApplicationBootstrap() {
    this.scheduleNext();
  }

  async onModuleDestroy() {
    this.stopped = true;
    clearTimeout(this.timer);
    await this.running;
    await this.queue.close();
  }

  async sendWaiting() {
    await this.jobs.sendWaiting((jobs) =>
      withTimeout(this.queue.addBulk(jobs.map(toJobWithoutPayload)), REDIS_TIMEOUT_MS),
    );
  }

  private scheduleNext() {
    if (this.stopped) return;
    this.timer = setTimeout(() => {
      this.running = this.sendAndReport().finally(() => this.scheduleNext());
    }, SEND_EVERY_MS);
  }

  private async sendAndReport() {
    try {
      await this.sendWaiting();
      if (this.failureReported) this.logger.log('Jobs are sent again');
      this.failureReported = false;
    } catch (error) {
      if (!this.failureReported)
        this.logger.error('Jobs are not sent, still trying', safeStack(error));
      this.failureReported = true;
    }
  }
}

function toJobWithoutPayload({ id, name }: WaitingJob) {
  return { name, data: {}, opts: { jobId: id } };
}
