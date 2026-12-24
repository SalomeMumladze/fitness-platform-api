import { Body, Controller, Delete, Get, Put, Query } from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { PlannerQueryDto } from './dto/planner-query.dto';

import {
  PlannerReadinessDateDto,
  UpsertPlannerReadinessDto,
} from './dto/planner-readiness.dto';

import { PlannerReadinessService } from './services/planner-readiness.service';

@ApiTags('Planner Readiness')
@ApiBearerAuth()
@Controller('planner/readiness')
export class PlannerReadinessController {
  constructor(private readonly service: PlannerReadinessService) {}

  @Get()
  findAll(@CurrentUser('id') userId: string, @Query() query: PlannerQueryDto) {
    return this.service.findAll(userId, query);
  }

  @Get('today')
  getToday(@CurrentUser('id') userId: string) {
    return this.service.getToday(userId);
  }

  @Get('entry')
  findOne(
    @CurrentUser('id') userId: string,
    @Query() query: PlannerReadinessDateDto,
  ) {
    return this.service.findOne(userId, query.date);
  }

  @Put()
  upsert(
    @CurrentUser('id') userId: string,
    @Body() dto: UpsertPlannerReadinessDto,
  ) {
    return this.service.upsert(userId, dto);
  }

  @Delete()
  remove(
    @CurrentUser('id') userId: string,
    @Query() query: PlannerReadinessDateDto,
  ) {
    return this.service.remove(userId, query.date);
  }
}
