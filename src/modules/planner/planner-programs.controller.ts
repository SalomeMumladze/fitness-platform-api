import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import {
  SaveTrainingProgramDto,
  TrainingProgramQueryDto,
  DuplicateTrainingProgramDto,
  EnrollTrainingProgramDto,
} from './dto/training-program.dto';

import { PlannerProgramService } from './services/planner-program.service';

import { PlannerProgramEnrollmentService } from './services/planner-program-enrollment.service';

@ApiTags('Training Programs')
@ApiBearerAuth()
@Controller('planner/programs')
export class PlannerProgramsController {
  constructor(
    private readonly service: PlannerProgramService,
    private readonly enrollments: PlannerProgramEnrollmentService,
  ) {}

  @Get()
  findAll(
    @CurrentUser('id') userId: string,
    @Query() query: TrainingProgramQueryDto,
  ) {
    return this.service.findAll(userId, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.findOne(userId, id);
  }

  @Post()
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: SaveTrainingProgramDto,
  ) {
    return this.service.create(userId, dto);
  }

  @Put(':id')
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveTrainingProgramDto,
  ) {
    return this.service.update(userId, id, dto);
  }

  @Post(':id/publish')
  publish(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.publish(userId, id);
  }

  @Post(':id/duplicate')
  duplicate(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DuplicateTrainingProgramDto,
  ) {
    return this.service.duplicate(userId, id, dto);
  }

  @Post(':id/archive')
  archive(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.archive(userId, id);
  }

  @Post(':id/enroll')
  enroll(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EnrollTrainingProgramDto,
  ) {
    return this.enrollments.enroll(userId, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.remove(userId, id);
  }
}
