import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../../auth/decorators/current-user.decorator';

import { RoutineAnalyticsService } from './routine-analytics.service';

import { RoutineProgressQueryDto } from './dto/routine-progress-query.dto';

@ApiTags('Workout Routine Analytics')
@ApiBearerAuth()
@Controller('workouts/routines')
export class RoutineAnalyticsController {
  constructor(private readonly analyticsService: RoutineAnalyticsService) {}

  @Get(':id/statistics')
  @ApiOperation({
    summary: 'Get workout routine statistics',
  })
  getStatistics(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.analyticsService.getStatistics(id, userId);
  }

  @Get(':id/progress')
  @ApiOperation({
    summary: 'Get workout routine progress',
  })
  getProgress(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: RoutineProgressQueryDto,
  ) {
    return this.analyticsService.getProgress(id, userId, query);
  }
}
