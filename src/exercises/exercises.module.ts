import { Module } from '@nestjs/common';

import { ExercisesController } from './exercises.controller';
import { ExercisesService } from './exercises.service';

import { CategoriesModule } from './categories/categories.module';
import { EquipmentModule } from './equipment/equipment.module';
import { MusclesModule } from './muscles/muscles.module';

@Module({
  // Register exercise-related modules.
  imports: [CategoriesModule, EquipmentModule, MusclesModule],

  controllers: [ExercisesController],
  providers: [ExercisesService],
})
export class ExercisesModule {}
