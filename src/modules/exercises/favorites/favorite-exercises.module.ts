import { Module } from '@nestjs/common';

import { FavoriteExercisesController } from './favorite-exercises.controller';
import { FavoriteExercisesService } from './favorite-exercises.service';

@Module({
  controllers: [FavoriteExercisesController],
  providers: [FavoriteExercisesService],
  exports: [FavoriteExercisesService],
})
export class FavoriteExercisesModule {}
