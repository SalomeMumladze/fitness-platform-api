import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

import { ExercisesService } from './exercises.service';

import { GetExercisesQueryDto } from './dto/get-exercises-query.dto';
import { GetExerciseQueryDto } from './dto/get-exercise-query.dto';

import type { ExerciseActor } from './types/exercise-management.types';

@ApiTags('Exercises')
@ApiBearerAuth()
@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  // Return a paginated list of accessible exercises.
  @Get()
  findAll(
    @CurrentUser() actor: ExerciseActor,
    @Query() query: GetExercisesQueryDto,
  ) {
    return this.exercisesService.findAll(query, actor);
  }

  // Return details only when the user has access.
  @Get('details/:id')
  findOne(
    @CurrentUser() actor: ExerciseActor,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: GetExerciseQueryDto,
  ) {
    return this.exercisesService.findOne(id, query.language, actor);
  }
}
