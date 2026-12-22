import { Body, Controller, Delete, Get, Put, Query } from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { PlannerNotesService } from './services/planner-notes.service';

import {
  PlannerNoteKeyDto,
  PlannerNotesQueryDto,
  UpsertPlannerNoteDto,
} from './dto/planner-note.dto';

@ApiTags('Planner Notes')
@ApiBearerAuth()
@Controller('planner/notes')
export class PlannerNotesController {
  constructor(private readonly notesService: PlannerNotesService) {}

  @Get()
  @ApiOperation({
    summary: 'Get daily and weekly notes',
  })
  findAll(
    @CurrentUser('id') userId: string,
    @Query() query: PlannerNotesQueryDto,
  ) {
    return this.notesService.findAll(userId, query);
  }

  @Get('entry')
  @ApiOperation({
    summary: 'Get a specific planner note',
  })
  findOne(
    @CurrentUser('id') userId: string,
    @Query() query: PlannerNoteKeyDto,
  ) {
    return this.notesService.findOne(userId, query);
  }

  @Put()
  @ApiOperation({
    summary: 'Create or update a planner note',
  })
  upsert(@CurrentUser('id') userId: string, @Body() dto: UpsertPlannerNoteDto) {
    return this.notesService.upsert(userId, dto);
  }

  @Delete()
  @ApiOperation({
    summary: 'Delete a planner note',
  })
  remove(@CurrentUser('id') userId: string, @Query() query: PlannerNoteKeyDto) {
    return this.notesService.remove(userId, query);
  }
}
