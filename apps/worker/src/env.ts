import { z } from 'zod';

export const env = z
  .object({
    NODE_ENV: z.enum(['development', 'production']).default('development'),
    DATABASE_URL: z.url(),
    REDIS_URL: z.url(),
    SMTP_URL: z.url(),
  })
  .parse(process.env);
