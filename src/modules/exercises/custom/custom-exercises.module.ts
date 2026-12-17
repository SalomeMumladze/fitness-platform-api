import { Module } from '@nestjs/common';

import { ExerciseManagementModule } from '../management/exercise-management.module';

import { CustomExercisesController } from './custom-exercises.controller';
import { CustomExerciseMediaController } from './custom-exercise-media.controller';

@Module({
  imports: [ExerciseManagementModule],

  controllers: [CustomExercisesController, CustomExerciseMediaController],
})
export class CustomExercisesModule {}
