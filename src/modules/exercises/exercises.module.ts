import { Module } from '@nestjs/common';

import { AdminGuard } from 'src/auth/guards/admin.guard';

import { StorageModule } from '../storage/storage.module';

import { ExercisesController } from './exercises.controller';
import { ExercisesService } from './exercises.service';

import { CategoriesModule } from './categories/categories.module';
import { EquipmentModule } from './equipment/equipment.module';
import { MusclesModule } from './muscles/muscles.module';

import { ExerciseMediaController } from './controllers/exercise-media.controller';
import { ExerciseMediaService } from './services/exercise-media.service';

import { FavoriteExercisesModule } from './favorites/favorite-exercises.module';
import { CustomExercisesModule } from './custom/custom-exercises.module';

@Module({
  imports: [
    CategoriesModule,
    EquipmentModule,
    MusclesModule,
    StorageModule,
    FavoriteExercisesModule,
    CustomExercisesModule,
  ],

  controllers: [ExercisesController, ExerciseMediaController],

  providers: [ExercisesService, ExerciseMediaService, AdminGuard],
})
export class ExercisesModule {}
