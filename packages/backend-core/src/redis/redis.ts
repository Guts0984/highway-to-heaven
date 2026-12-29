import { Redis } from 'ioredis';

export function createRedis(url: string) {
  // BullMQ refuses connections that give up on a command after a few retries.
  return new Redis(url, { maxRetriesPerRequest: null });
}
