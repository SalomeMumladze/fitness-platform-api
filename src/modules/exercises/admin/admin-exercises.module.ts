import { Module } from '@nestjs/common';

import { ExerciseManagementModule } from '../management/exercise-management.module';

import { AdminExercisesController } from './admin-exercises.controller';
import { AdminExerciseMediaController } from './admin-exercise-media.controller';

@Module({
  imports: [ExerciseManagementModule],

  controllers: [AdminExercisesController, AdminExerciseMediaController],
})
export class AdminExercisesModule {}
