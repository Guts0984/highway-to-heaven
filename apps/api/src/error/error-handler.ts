import { type ServerResponse, STATUS_CODES } from 'node:http';
import { currentTraceId, DomainError, safeStack } from '@hth/backend-core';
import {
  type ErrorCode,
  PROBLEM_DETAILS_CONTENT_TYPE,
  type ProblemDetails,
  STATUS_OF_CODE,
} from '@hth/contracts';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';

@Catch()
export class ErrorHandler implements ExceptionFilter {
  private readonly logger = new Logger('Errors');

  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<ServerResponse>();
    const problem = toProblem(error);

    if (problem.status >= 500) this.logger.error('Request failed', safeStack(error));
    // Too late for an answer, so the visitor should at least see that it broke off.
    if (response.headersSent) return response.destroy();

    response
      .writeHead(problem.status, { 'Content-Type': PROBLEM_DETAILS_CONTENT_TYPE })
      .end(JSON.stringify(problem));
  }
}

function toProblem(error: unknown): ProblemDetails {
  const { status, code } = statusAndCode(error);
  return {
    title: STATUS_CODES[status] ?? 'Error',
    status,
    code,
    details: error instanceof DomainError ? error.details : undefined,
    traceId: currentTraceId(),
  };
}

function statusAndCode(error: unknown): { status: number; code: ErrorCode } {
  if (error instanceof DomainError) return { status: STATUS_OF_CODE[error.code], code: error.code };

  const status = frameworkStatus(error);
  if (status === 404) return { status, code: 'NOT_FOUND' };
  if (status >= 400 && status < 500) return { status, code: 'BAD_REQUEST' };
  return { status: 500, code: 'INTERNAL_ERROR' };
}

function frameworkStatus(error: unknown): number {
  if (error instanceof HttpException) return error.getStatus();
  // Express throws plain errors with a status, for example when a body is too large.
  if (error instanceof Error && 'statusCode' in error) return Number(error.statusCode);
  return 500;
}
