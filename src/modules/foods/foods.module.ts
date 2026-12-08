import { Module } from '@nestjs/common';

import { FoodsController } from './foods.controller';
import { FoodsService } from './foods.service';

import { CategoriesModule } from './categories/categories.module';
import { FavoritesModule } from './favorites/favorites.module';

@Module({
  imports: [CategoriesModule, FavoritesModule],
  controllers: [FoodsController],
  providers: [FoodsService],
})
export class FoodsModule {}
