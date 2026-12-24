import { Controller, Get, Query } from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { PlannerQueryDto } from './dto/planner-query.dto';

import { PlannerStatisticsService } from './services/planner-statistics.service';

@ApiTags('Planner Statistics')
@ApiBearerAuth()
@Controller('planner/statistics')
export class PlannerStatisticsController {
  constructor(private readonly service: PlannerStatisticsService) {}

  @Get()
  getStatistics(
    @CurrentUser('id') userId: string,
    @Query() query: PlannerQueryDto,
  ) {
    return this.service.getStatistics(userId, query);
  }
}
