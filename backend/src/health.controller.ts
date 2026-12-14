import { Controller, Get } from '@nestjs/common';

@Controller()
export class HealthController {
  @Get('health')
  health() {
    return { success: true, status: 'ok', service: 'bsdo-backend', timestamp: new Date().toISOString() };
  }
}
