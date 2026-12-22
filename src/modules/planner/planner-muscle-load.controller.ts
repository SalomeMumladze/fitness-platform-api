import { Controller, Get, Query } from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { PlannerQueryDto } from './dto/planner-query.dto';

import { PlannerMuscleLoadService } from './services/planner-muscle-load.service';

@ApiTags('Planner Muscle Load')
@ApiBearerAuth()
@Controller('planner/muscle-load')
export class PlannerMuscleLoadController {
  constructor(private readonly service: PlannerMuscleLoadService) {}

  @Get()
  getMuscleLoad(
    @CurrentUser('id') userId: string,
    @Query() query: PlannerQueryDto,
  ) {
    return this.service.getMuscleLoad(userId, query);
  }
}
