import { Module } from '@nestjs/common';
import { CategoriesModule } from './categories/categories.module';
import { EquipmentModule } from './equipment/equipment.module';

@Module({
  imports: [CategoriesModule, EquipmentModule],
})
export class ExercisesModule {}
