import {
  Controller,
  Delete,
  Get,
  Put,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../auth/decorators/current-user.decorator';

import { FavoritesService } from './favorites.service';

@ApiTags('Favorite Foods')
@ApiBearerAuth()
@Controller('foods/favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Get()
  findAll(@CurrentUser('id') userId: string) {
    return this.favoritesService.findAll(userId);
  }

  @Put(':foodId')
  add(
    @CurrentUser('id') userId: string,
    @Param('foodId', ParseUUIDPipe) foodId: string,
  ) {
    return this.favoritesService.add(userId, foodId);
  }

  @Delete(':foodId')
  remove(
    @CurrentUser('id') userId: string,
    @Param('foodId', ParseUUIDPipe) foodId: string,
  ) {
    return this.favoritesService.remove(userId, foodId);
  }
}
