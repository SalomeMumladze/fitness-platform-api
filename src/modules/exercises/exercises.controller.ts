import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { ExercisesService } from './exercises.service';
import { GetExercisesQueryDto } from './dto/get-exercises-query.dto';
import { GetExerciseQueryDto } from './dto/get-exercise-query.dto';

@ApiTags('Exercises')
@ApiBearerAuth()
@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  // Return a paginated and filtered exercise list.
  @Get()
  findAll(@Query() query: GetExercisesQueryDto) {
    return this.exercisesService.findAll(query);
  }

  // Return complete exercise details by UUID.
  @Get('details/:id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: GetExerciseQueryDto,
  ) {
    return this.exercisesService.findOne(id, query.language);
  }
}
