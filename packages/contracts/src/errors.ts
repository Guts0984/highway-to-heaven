export const STATUS_OF_CODE = {
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
} as const;

export type ErrorCode = keyof typeof STATUS_OF_CODE;

export type ErrorDetails = Record<string, unknown>;

/** What the api answers when something fails. The format is Problem Details, RFC 9457. */
export interface ProblemDetails {
  title: string;
  status: number;
  code: ErrorCode;
  details?: ErrorDetails;
  traceId?: string;
}

export const PROBLEM_DETAILS_CONTENT_TYPE = 'application/problem+json';
