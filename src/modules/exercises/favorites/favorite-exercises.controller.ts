import {
  Controller,
  Get,
  Put,
  Delete,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';

import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

import { FavoriteExercisesService } from './favorite-exercises.service';

@ApiTags('Favorite Exercises')
@ApiBearerAuth()
@Controller('exercises/favorites')
export class FavoriteExercisesController {
  constructor(
    private readonly favoriteExercisesService: FavoriteExercisesService,
  ) {}

  @Get()
  findAll(@CurrentUser('id') userId: string) {
    return this.favoriteExercisesService.findAll(userId);
  }

  @Put(':exerciseId')
  add(
    @CurrentUser('id') userId: string,
    @Param('exerciseId', ParseUUIDPipe) exerciseId: string,
  ) {
    return this.favoriteExercisesService.add(userId, exerciseId);
  }

  @Delete(':exerciseId')
  remove(
    @CurrentUser('id') userId: string,
    @Param('exerciseId', ParseUUIDPipe) exerciseId: string,
  ) {
    return this.favoriteExercisesService.remove(userId, exerciseId);
  }
}
