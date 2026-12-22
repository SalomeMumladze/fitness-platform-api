import { Controller, Get } from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { PlannerRecoveryService } from './services/planner-recovery.service';

@ApiTags('Planner Recovery')
@ApiBearerAuth()
@Controller('planner/recovery')
export class PlannerRecoveryController {
  constructor(private readonly service: PlannerRecoveryService) {}

  @Get()
  getRecovery(@CurrentUser('id') userId: string) {
    return this.service.getRecovery(userId);
  }
}
