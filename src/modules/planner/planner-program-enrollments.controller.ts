import { Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { PlannerProgramEnrollmentService } from './services/planner-program-enrollment.service';

@ApiTags('Training Program Enrollments')
@ApiBearerAuth()
@Controller('planner/program-enrollments')
export class PlannerProgramEnrollmentsController {
  constructor(private readonly service: PlannerProgramEnrollmentService) {}

  @Get()
  findAll(@CurrentUser('id') userId: string) {
    return this.service.findAll(userId);
  }

  @Get(':id')
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.findOne(userId, id);
  }

  @Post(':id/pause')
  pause(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.pause(userId, id);
  }

  @Post(':id/resume')
  resume(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.resume(userId, id);
  }

  @Post(':id/cancel')
  cancel(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.cancel(userId, id);
  }

  @Post(':id/complete')
  complete(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.complete(userId, id);
  }
}
