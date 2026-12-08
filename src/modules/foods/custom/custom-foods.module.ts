import { Module } from '@nestjs/common';

import { CustomFoodsController } from './custom-foods.controller';
import { CustomFoodsService } from './custom-foods.service';

@Module({
  controllers: [CustomFoodsController],
  providers: [CustomFoodsService],
})
export class CustomFoodsModule {}
