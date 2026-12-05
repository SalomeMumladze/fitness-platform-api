import { Module } from '@nestjs/common';

import { MusclesController } from './muscles.controller';
import { MusclesService } from './muscles.service';

@Module({
  // Register muscle endpoints.
  controllers: [MusclesController],

  // Register muscle business logic.
  providers: [MusclesService],
})
export class MusclesModule {}
