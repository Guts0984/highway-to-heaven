import { AppLogger } from '@hth/backend-core';
import { Controller, Get, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { configureHttp } from '../../src/configure-http.js';
import { TRACE_ID_HEADER } from '../../src/middleware/trace-request.js';

@Controller()
class ExampleController {
  @Get('works')
  works() {
    return 'ok';
  }
}

let app: INestApplication;
const stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true);

beforeAll(async () => {
  const module = await Test.createTestingModule({ controllers: [ExampleController] }).compile();
  app = module.createNestApplication({ logger: new AppLogger({ json: true }) });
  configureHttp(app);
  await app.listen(0, '127.0.0.1');
  stdout.mockClear();
});

afterAll(async () => {
  await app.close();
  stdout.mockRestore();
});

it('logs a request without its query', async () => {
  const response = await fetch(`${await app.getUrl()}/works?email=anna@example.com`);

  await vi.waitFor(() => expect(stdout).toHaveBeenCalledTimes(1));
  const line = String(stdout.mock.calls[0]?.[0]);
  expect(JSON.parse(line)).toMatchObject({
    message: 'GET /works 200',
    path: '/works',
    status: 200,
    traceId: response.headers.get(TRACE_ID_HEADER),
  });
  expect(line).not.toContain('anna@example.com');
});
