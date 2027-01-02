import { runWithTraceId, safeStack } from '@hth/backend-core';
import { JOB_QUEUE } from '@hth/contracts';
import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { Worker } from 'bullmq';
import { JOB_HANDLERS, type JobHandler } from './job-handler.js';
import { JobRepository } from './job.repository.js';
import { REDIS_URL } from './redis-url.js';

const JOBS_AT_ONCE = 5;
const alreadyLoggedByConnectionsModule = () => {};

@Injectable()
export class JobPicker implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger('Jobs');
  private worker?: Worker;

  constructor(
    private readonly jobs: JobRepository,
    @Inject(JOB_HANDLERS) private readonly handlers: JobHandler[],
    @Inject(REDIS_URL) private readonly redisUrl: string,
  ) {}

  onApplicationBootstrap() {
    this.worker = new Worker(JOB_QUEUE, (job) => this.process(String(job.id)), {
      connection: { url: this.redisUrl, maxRetriesPerRequest: null },
      concurrency: JOBS_AT_ONCE,
    });
    this.worker.on('error', alreadyLoggedByConnectionsModule);
  }

  async onModuleDestroy() {
    await this.worker?.close();
  }

  async process(id: string) {
    const job = await this.jobs.findNotDone(id);
    if (!job?.payload) return;
    const { name, payload } = job;

    await runWithTraceId(job.traceId ?? id, async () => {
      try {
        const handler = this.handlers.find((candidate) => candidate.name === name);
        if (!handler) throw new Error(`Nobody handles the job ${name}`);
        await handler.handle(payload, id);
        await this.jobs.markDone(id);
        this.logger.log(`${name} done`, { jobId: id });
      } catch (error) {
        const safeError = withoutQueryValues(error);
        this.logger.error(`${name} failed`, safeError.message);
        throw safeError;
      }
    });
  }
}

function withoutQueryValues(error: unknown) {
  return new Error(safeStack(error));
}
