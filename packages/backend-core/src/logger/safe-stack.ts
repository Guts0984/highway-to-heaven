import { DrizzleQueryError } from 'drizzle-orm';

/** The stack of an error, without the values of a failed query: they can be emails or tokens. */
export function safeStack(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  if (!(error instanceof DrizzleQueryError)) return error.stack ?? error.message;

  const calls = error.stack?.split('\n').filter((line) => /^\s+at /.test(line)) ?? [];
  return [`Failed query: ${error.query}`, `Reason: ${error.cause?.message}`, ...calls].join('\n');
}
