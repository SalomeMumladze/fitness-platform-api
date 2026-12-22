import { Body, Controller, Post } from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { PlannerBulkActionDto } from './dto/planner-bulk-action.dto';

import { PlannerBulkService } from './services/planner-bulk.service';

@ApiTags('Planner Bulk Actions')
@ApiBearerAuth()
@Controller('planner/bulk')
export class PlannerBulkController {
  constructor(private readonly service: PlannerBulkService) {}

  @Post()
  execute(
    @CurrentUser('id') userId: string,
    @Body() dto: PlannerBulkActionDto,
  ) {
    return this.service.execute(userId, dto);
  }
}
