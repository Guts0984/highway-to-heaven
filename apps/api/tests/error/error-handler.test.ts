import { DomainError, AppLogger } from '@hth/backend-core';
import { PROBLEM_DETAILS_CONTENT_TYPE } from '@hth/contracts';
import { Controller, Get, type INestApplication, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  it,
  type MockInstance,
  vi,
} from 'vitest';
import { configureHttp } from '../../src/configure-http.js';
import { TRACE_ID_HEADER } from '../../src/middleware/trace-request.js';

@Controller()
class ExampleController {
  @Get('refused')
  refused() {
    throw new DomainError('BAD_REQUEST', { seats: 10 });
  }

  @Get('broken')
  broken() {
    throw new Error('the database password is wrong');
  }

  @Post('body')
  body() {
    return 'ok';
  }
}

let app: INestApplication;
let stderr: MockInstance;

beforeAll(async () => {
  const module = await Test.createTestingModule({ controllers: [ExampleController] }).compile();
  app = module.createNestApplication({ logger: new AppLogger({ json: true }) });
  configureHttp(app);
  await app.listen(0, '127.0.0.1');
});

beforeEach(() => {
  vi.spyOn(process.stdout, 'write').mockReturnValue(true);
  stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
});

afterEach(() => vi.restoreAllMocks());
afterAll(() => app.close());

const request = async (path: string, init?: RequestInit) =>
  fetch(`${await app.getUrl()}${path}`, init);
const logs = (stream: MockInstance) =>
  stream.mock.calls.map(([line]) => JSON.parse(String(line)) as Record<string, unknown>);

it('turns a DomainError into Problem Details', async () => {
  const response = await request('/refused');

  expect(response.status).toBe(400);
  expect(response.headers.get('content-type')).toBe(PROBLEM_DETAILS_CONTENT_TYPE);
  expect(await response.json()).toEqual({
    title: 'Bad Request',
    status: 400,
    code: 'BAD_REQUEST',
    details: { seats: 10 },
    traceId: response.headers.get(TRACE_ID_HEADER),
  });
});

it('hides an unexpected error from the visitor and logs it with the same trace ID', async () => {
  const response = await request('/broken');
  const body = await response.text();

  expect(response.status).toBe(500);
  expect(body).toContain('INTERNAL_ERROR');
  expect(body).not.toContain('password');
  expect(logs(stderr)).toEqual([
    expect.objectContaining({
      stack: expect.stringContaining('the database password is wrong'),
      traceId: response.headers.get(TRACE_ID_HEADER),
    }),
  ]);
});

it('uses the same format for an unknown address', async () => {
  const response = await request('/nothing-here');

  expect(response.status).toBe(404);
  expect(await response.json()).toMatchObject({ code: 'NOT_FOUND' });
});

it.each([
  ['broken JSON', '{', 400],
  ['a body that is too large', JSON.stringify('x'.repeat(200_000)), 413],
])('uses the same format for %s', async (_name, body, status) => {
  const headers = { 'Content-Type': 'application/json' };
  const response = await request('/body', { method: 'POST', headers, body });

  expect(response.status).toBe(status);
  expect(await response.json()).toMatchObject({
    code: 'BAD_REQUEST',
    traceId: response.headers.get(TRACE_ID_HEADER),
  });
});
