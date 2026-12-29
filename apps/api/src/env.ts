import { z } from 'zod';

export const env = z
  .object({ PORT: z.coerce.number().int().positive().default(3000) })
  .parse(process.env);
