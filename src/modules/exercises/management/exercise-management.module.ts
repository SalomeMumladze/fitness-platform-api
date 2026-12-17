import { Module } from '@nestjs/common';

import { StorageModule } from 'src/modules/storage/storage.module';

import { ExerciseManagementService } from './exercise-management.service';
import { ExerciseMediaManagementService } from './exercise-media-management.service';

@Module({
  imports: [StorageModule],

  providers: [ExerciseManagementService, ExerciseMediaManagementService],

  exports: [ExerciseManagementService, ExerciseMediaManagementService],
})
export class ExerciseManagementModule {}
