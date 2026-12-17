import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

import { ExercisesService } from './exercises.service';

import { GetExercisesQueryDto } from './dto/get-exercises-query.dto';
import { GetExerciseQueryDto } from './dto/get-exercise-query.dto';

@ApiTags('Exercises')
@ApiBearerAuth()
@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  // Return a paginated list of accessible exercises.
  @Get()
  findAll(
    @CurrentUser('id') userId: string,
    @Query() query: GetExercisesQueryDto,
  ) {
    return this.exercisesService.findAll(query, userId);
  }

  // Return details only when the user has access.
  @Get('details/:id')
  findOne(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: GetExerciseQueryDto,
  ) {
    return this.exercisesService.findOne(id, query.language, userId);
  }
}
