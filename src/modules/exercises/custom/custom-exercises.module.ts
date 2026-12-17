import { Module } from '@nestjs/common';

import { StorageModule } from 'src/modules/storage/storage.module';

import { CustomExercisesController } from './custom-exercises.controller';
import { CustomExercisesService } from './dto/custom-exercises.service';

import { CustomExerciseMediaController } from './custom-exercise-media.controller';
import { CustomExerciseMediaService } from './custom-exercise-media.service';

@Module({
  imports: [StorageModule],

  controllers: [CustomExercisesController, CustomExerciseMediaController],

  providers: [CustomExercisesService, CustomExerciseMediaService],
})
export class CustomExercisesModule {}
