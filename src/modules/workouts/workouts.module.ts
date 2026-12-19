import { Module } from '@nestjs/common';

import { RoutinesModule } from './routines/routines.module';
import { SessionsModule } from './sessions/sessions.module';

@Module({
  imports: [RoutinesModule, SessionsModule],
})
export class WorkoutsModule {}
