import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  HealthCheckService,
  HealthCheck,
  MongooseHealthIndicator,
} from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly mongoose: MongooseHealthIndicator,
    private readonly configService: ConfigService,
  ) {}

  @Get()
  getHealth() {
    return {
      status: 'ok',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  @HealthCheck()
  async getReady() {
    const openaiConfigured = !!this.configService.get<string>('openai.apiKey');

    const checks = await this.health.check([
      () => this.mongoose.pingCheck('mongodb'),
    ]);

    return {
      ...checks,
      openai: {
        status: openaiConfigured ? 'up' : 'down',
      },
    };
  }
}
