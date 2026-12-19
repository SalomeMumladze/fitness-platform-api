import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../auth/decorators/current-user.decorator';

import { ExerciseHistoryService } from './exercise-history.service';

import { ExerciseHistoryQueryDto } from './dto/exercise-history-query.dto';

import { ExerciseProgressQueryDto } from './dto/exercise-progress-query.dto';

@ApiTags('Exercise History')
@ApiBearerAuth()
@Controller('exercises')
export class ExerciseHistoryController {
  constructor(
    private readonly exerciseHistoryService: ExerciseHistoryService,
  ) {}

  @Get(':id/history')
  @ApiOperation({
    summary: 'Get exercise workout history',
  })
  findHistory(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) exerciseId: string,
    @Query() query: ExerciseHistoryQueryDto,
  ) {
    return this.exerciseHistoryService.findHistory(exerciseId, userId, query);
  }

  @Get(':id/routines')
  @ApiOperation({
    summary: 'Get routines containing an exercise',
  })
  findRoutines(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) exerciseId: string,
  ) {
    return this.exerciseHistoryService.findRoutines(exerciseId, userId);
  }

  @Get(':id/statistics')
  @ApiOperation({
    summary: 'Get exercise statistics and personal records',
  })
  findStatistics(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) exerciseId: string,
    @Query() query: ExerciseProgressQueryDto,
  ) {
    return this.exerciseHistoryService.findStatistics(
      exerciseId,
      userId,
      query,
    );
  }

  @Get(':id/progress')
  @ApiOperation({
    summary: 'Get exercise progress over time',
  })
  findProgress(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) exerciseId: string,
    @Query() query: ExerciseProgressQueryDto,
  ) {
    return this.exerciseHistoryService.findProgress(exerciseId, userId, query);
  }
}
