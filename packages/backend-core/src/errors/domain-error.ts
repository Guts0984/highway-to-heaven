import type { ErrorCode, ErrorDetails } from '@hth/contracts';

/** A business rule said no. The visitor sees the code and the details, so no secrets in them. */
export class DomainError extends Error {
  override readonly name = 'DomainError';

  constructor(
    readonly code: ErrorCode,
    readonly details?: ErrorDetails,
  ) {
    super(code);
  }
}
