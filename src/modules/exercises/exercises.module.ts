import { Module } from '@nestjs/common';

import { StorageModule } from '../storage/storage.module';

import { ExercisesController } from './exercises.controller';
import { ExercisesService } from './exercises.service';

import { CategoriesModule } from './categories/categories.module';
import { EquipmentModule } from './equipment/equipment.module';
import { MusclesModule } from './muscles/muscles.module';

import { FavoriteExercisesModule } from './favorites/favorite-exercises.module';
import { CustomExercisesModule } from './custom/custom-exercises.module';
import { AdminExercisesModule } from './admin/admin-exercises.module';

import { ExerciseHistoryModule } from './history/exercise-history.module';

@Module({
  imports: [
    CategoriesModule,
    EquipmentModule,
    MusclesModule,
    StorageModule,
    FavoriteExercisesModule,
    CustomExercisesModule,
    AdminExercisesModule,
    ExerciseHistoryModule,
  ],

  controllers: [ExercisesController],

  providers: [ExercisesService],
})
export class ExercisesModule {}
