import { Module } from '@nestjs/common';

import { CustomFoodsController } from './custom-foods.controller';
import { CustomFoodsService } from './custom-foods.service';

import { CustomFoodImagesModule } from './images/custom-food-images.module';

@Module({
  imports: [CustomFoodImagesModule],
  controllers: [CustomFoodsController],
  providers: [CustomFoodsService],
})
export class CustomFoodsModule {}
