import { Module } from '@nestjs/common';

import { FoodsController } from './foods.controller';
import { FoodsService } from './foods.service';

import { CategoriesModule } from './categories/categories.module';
import { FavoritesModule } from './favorites/favorites.module';
import { CustomFoodsModule } from './custom/custom-foods.module';

@Module({
  imports: [CategoriesModule, FavoritesModule, CustomFoodsModule],
  controllers: [FoodsController],
  providers: [FoodsService],
})
export class FoodsModule {}
