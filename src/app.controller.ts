import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';

import { ApiTags, ApiOperation, ApiOkResponse } from '@nestjs/swagger';

import { AppService } from './app.service.js';

@ApiTags('System')
@Controller({
  version: VERSION_NEUTRAL,
})
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  @ApiOperation({
    summary: 'Check API health status',
  })
  @ApiOkResponse({
    description: 'API is running successfully',
  })
  getHealth() {
    return this.appService.getHealth();
  }
}
