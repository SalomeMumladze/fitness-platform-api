import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { CreateRecurrenceDto } from './dto/create-recurrence.dto';

import { UpdateRecurrenceDto } from './dto/update-recurrence.dto';

import { PlannerRecurrenceService } from './services/planner-recurrence.service';

@ApiTags('Planner')
@ApiBearerAuth()
@Controller('planner/recurrences')
export class PlannerRecurrenceController {
  constructor(private readonly recurrenceService: PlannerRecurrenceService) {}

  @Get()
  @ApiOperation({
    summary: 'Get recurring workout schedules',
  })
  findAll(@CurrentUser('id') userId: string) {
    return this.recurrenceService.findAll(userId);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get recurring workout details',
  })
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.recurrenceService.findOne(userId, id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a recurring workout',
  })
  create(@CurrentUser('id') userId: string, @Body() dto: CreateRecurrenceDto) {
    return this.recurrenceService.create(userId, dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update a recurring workout',
  })
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRecurrenceDto,
  ) {
    return this.recurrenceService.update(userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Deactivate a recurring workout',
  })
  remove(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.recurrenceService.remove(userId, id);
  }
}
