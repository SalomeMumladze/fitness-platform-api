import { Module } from '@nestjs/common';

import { RoutinesModule } from './routines/routines.module';

@Module({
  imports: [RoutinesModule],
})
export class WorkoutsModule {}
