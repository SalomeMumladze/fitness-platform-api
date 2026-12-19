import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../auth/decorators/current-user.decorator';

import { RoutineQueryDto } from '../routines/dto/routine-query.dto';

import { SessionsService } from './sessions.service';

import { StartSessionDto } from './dto/tart-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { SessionVersionDto } from './dto/session-version.dto';
import { SessionHistoryQueryDto } from './dto/session-history-query.dto';
import { UpdateSessionHistoryDto } from './dto/update-session-history.dto';

@ApiTags('Workout Sessions')
@ApiBearerAuth()
@Controller('workouts/sessions')
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Get()
  @ApiOperation({ summary: 'Get workout history' })
  findHistory(
    @CurrentUser('id') userId: string,
    @Query() query: SessionHistoryQueryDto,
  ) {
    return this.sessionsService.findHistory(userId, query);
  }

  @Get('active')
  @ApiOperation({ summary: 'Get active workout session' })
  findActive(@CurrentUser('id') userId: string) {
    return this.sessionsService.findActive(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get workout session details' })
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.sessionsService.findOne(id, userId);
  }

  @Post()
  @ApiOperation({ summary: 'Start workout session' })
  start(
    @CurrentUser('id') userId: string,
    @Body() dto: StartSessionDto,
    @Query() query: RoutineQueryDto,
  ) {
    return this.sessionsService.start(userId, dto, query.language);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update active workout' })
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSessionDto,
    @Query() query: RoutineQueryDto,
  ) {
    return this.sessionsService.update(id, userId, dto, query.language);
  }

  @Patch(':id/history')
  @ApiOperation({ summary: 'Edit completed workout' })
  updateHistory(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSessionHistoryDto,
    @Query() query: RoutineQueryDto,
  ) {
    return this.sessionsService.updateHistory(id, userId, dto, query.language);
  }

  @Post(':id/finish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Finish workout session' })
  finish(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SessionVersionDto,
  ) {
    return this.sessionsService.finish(id, userId, dto);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel workout session' })
  cancel(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SessionVersionDto,
  ) {
    return this.sessionsService.cancel(id, userId, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete completed workout' })
  removeHistory(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.sessionsService.removeHistory(id, userId);
  }
}
