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

import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { CurrentUser } from '../../../auth/decorators/current-user.decorator';

import { RoutinesService } from './routines.service';

import { CreateRoutineDto } from './dto/create-routine.dto';
import { UpdateRoutineDto } from './dto/update-routine.dto';
import { RoutineQueryDto } from './dto/routine-query.dto';

@ApiTags('Workout Routines')
@ApiBearerAuth()
@Controller('workouts/routines')
export class RoutinesController {
  constructor(
    private readonly routinesService: RoutinesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get my workout routines' })
  findAll(
    @CurrentUser('id') userId: string,
    @Query() query: RoutineQueryDto,
  ) {
    return this.routinesService.findAll(
      userId,
      query.language,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get workout routine details' })
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: RoutineQueryDto,
  ) {
    return this.routinesService.findOne(
      id,
      userId,
      query.language,
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create workout routine' })
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateRoutineDto,
    @Query() query: RoutineQueryDto,
  ) {
    return this.routinesService.create(
      userId,
      dto,
      query.language,
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update workout routine' })
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRoutineDto,
    @Query() query: RoutineQueryDto,
  ) {
    return this.routinesService.update(
      id,
      userId,
      dto,
      query.language,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete workout routine' })
  remove(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.routinesService.remove(id, userId);
  }

  @Post(':id/duplicate')
  @ApiOperation({ summary: 'Duplicate workout routine' })
  duplicate(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: RoutineQueryDto,
  ) {
    return this.routinesService.duplicate(
      id,
      userId,
      query.language,
    );
  }
}