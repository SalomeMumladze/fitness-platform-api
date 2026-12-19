import { Module } from '@nestjs/common';

import { ExerciseHistoryController } from './exercise-history.controller';

import { ExerciseHistoryService } from './exercise-history.service';

@Module({
  controllers: [ExerciseHistoryController],
  providers: [ExerciseHistoryService],
  exports: [ExerciseHistoryService],
})
export class ExerciseHistoryModule {}
