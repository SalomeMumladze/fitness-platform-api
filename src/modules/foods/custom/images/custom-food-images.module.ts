import { Module } from '@nestjs/common';

import { CustomFoodImagesController } from './custom-food-images.controller';
import { CustomFoodImagesService } from './custom-food-images.service';

@Module({
  controllers: [CustomFoodImagesController],
  providers: [CustomFoodImagesService],
})
export class CustomFoodImagesModule {}
