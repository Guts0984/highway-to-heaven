import { z } from 'zod';

export const env = z.object({ REDIS_URL: z.url() }).parse(process.env);
