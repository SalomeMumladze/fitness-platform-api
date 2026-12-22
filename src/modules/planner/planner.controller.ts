import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { PlannerService } from './services/planner.service';

import { PlannerQueryDto } from './dto/planner-query.dto';

import { CreatePlannerTaskDto } from './dto/create-planner-task.dto';

import { MovePlannerTaskDto } from './dto/move-planner-task.dto';

import { UpdatePlannerTaskDto } from './dto/update-planner-task.dto';
import { DuplicatePlannerTaskDto } from './dto/duplicate-planner-task.dto';

import { CopyPlannerWeekDto } from './dto/copy-planner-week.dto';

@ApiTags('Planner')
@ApiBearerAuth()
@Controller('planner/tasks')
export class PlannerController {
  constructor(private readonly plannerService: PlannerService) {}

  @Get()
  @ApiOperation({
    summary: 'Get planner calendar tasks',
  })
  findAll(@CurrentUser('id') userId: string, @Query() query: PlannerQueryDto) {
    return this.plannerService.findAll(userId, query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get planner task details',
  })
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.plannerService.findOne(userId, id);
  }

  @Post()
  @ApiOperation({
    summary: 'Schedule a workout task',
  })
  create(@CurrentUser('id') userId: string, @Body() dto: CreatePlannerTaskDto) {
    return this.plannerService.create(userId, dto);
  }

  @Patch(':id/move')
  @ApiOperation({
    summary: 'Move or reorder a planner task',
  })
  move(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MovePlannerTaskDto,
  ) {
    return this.plannerService.move(userId, id, dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update a planner task',
  })
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlannerTaskDto,
  ) {
    return this.plannerService.update(userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Remove a planner task',
  })
  remove(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.plannerService.remove(userId, id);
  }
  @Post('copy-week')
  @ApiOperation({
    summary: 'Copy planner tasks to another week',
  })
  copyWeek(@CurrentUser('id') userId: string, @Body() dto: CopyPlannerWeekDto) {
    return this.plannerService.copyWeek(userId, dto);
  }

  @Post(':id/duplicate')
  @ApiOperation({
    summary: 'Duplicate a planner task',
  })
  duplicate(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DuplicatePlannerTaskDto,
  ) {
    return this.plannerService.duplicate(userId, id, dto);
  }
}
