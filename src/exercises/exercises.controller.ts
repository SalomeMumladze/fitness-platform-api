import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { ExercisesService } from './exercises.service';
import { GetExercisesQueryDto } from './dto/get-exercises-query.dto';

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
}
