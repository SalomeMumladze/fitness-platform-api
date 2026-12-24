import { Controller, Get, Query } from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { PlannerQueryDto } from './dto/planner-query.dto';

import { PlannerInsightsService } from './services/planner-insights.service';

@ApiTags('Planner Insights')
@ApiBearerAuth()
@Controller('planner/insights')
export class PlannerInsightsController {
  constructor(private readonly service: PlannerInsightsService) {}

  @Get()
  getInsights(
    @CurrentUser('id') userId: string,
    @Query() query: PlannerQueryDto,
  ) {
    return this.service.getInsights(userId, query);
  }
}
