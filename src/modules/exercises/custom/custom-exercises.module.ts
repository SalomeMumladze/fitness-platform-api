import { Module } from '@nestjs/common';

import { CustomExercisesController } from './custom-exercises.controller';
import { CustomExercisesService } from './dto/custom-exercises.service';

@Module({
  controllers: [CustomExercisesController],
  providers: [CustomExercisesService],
})
export class CustomExercisesModule {}
