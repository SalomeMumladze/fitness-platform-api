import { Controller, Get, Query } from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { PlannerStatisticsService } from './services/planner-statistics.service';

import { PlannerQueryDto } from './dto/planner-query.dto';

@ApiTags('Planner')
@ApiBearerAuth()
@Controller('planner/statistics')
export class PlannerStatisticsController {
  constructor(private readonly statisticsService: PlannerStatisticsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get planner statistics for a date range',
  })
  getStatistics(
    @CurrentUser('id') userId: string,
    @Query() query: PlannerQueryDto,
  ) {
    return this.statisticsService.getStatistics(userId, query);
  }
}
