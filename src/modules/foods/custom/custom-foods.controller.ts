import {
  Controller,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../auth/decorators/current-user.decorator';

import { CustomFoodsService } from './custom-foods.service';

import { CreateCustomFoodDto } from './dto/create-custom-food.dto';
import { UpdateCustomFoodDto } from './dto/update-custom-food.dto';

@ApiTags('Custom Foods')
@ApiBearerAuth()
@Controller('foods/custom')
export class CustomFoodsController {
  constructor(private readonly customFoodsService: CustomFoodsService) {}

  @Post()
  create(@CurrentUser('id') userId: string, @Body() dto: CreateCustomFoodDto) {
    return this.customFoodsService.create(userId, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCustomFoodDto,
  ) {
    return this.customFoodsService.update(userId, id, dto);
  }

  @Delete(':id')
  remove(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.customFoodsService.remove(userId, id);
  }
}
