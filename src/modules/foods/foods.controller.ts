import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { FoodsService } from './foods.service';

import { GetFoodsQueryDto } from './dto/get-foods-query.dto';
import { GetFoodQueryDto } from './dto/get-food-query.dto';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

@ApiTags('Foods')
@ApiBearerAuth()
@Controller('foods')
export class FoodsController {
  constructor(private readonly foodsService: FoodsService) {}

  // Return a paginated and filtered food list.
  @Get()
  findAll(@Query() query: GetFoodsQueryDto, @CurrentUser('id') userId: string) {
    return this.foodsService.findAll(query, userId);
  }

  // Return complete food details by UUID.
  @Get('details/:id')
  @Get('details/:id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: GetFoodQueryDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.foodsService.findOne(id, query.language, userId);
  }
}
