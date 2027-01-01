import type { ServerResponse } from 'node:http';
import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { HealthService } from './health.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  async check(@Res({ passthrough: true }) response: ServerResponse) {
    const health = await this.health.check();
    if (health.status !== 'ok') response.statusCode = HttpStatus.SERVICE_UNAVAILABLE;
    return health;
  }
}
