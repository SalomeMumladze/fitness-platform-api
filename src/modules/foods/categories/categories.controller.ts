import {
  Controller,
  Get,
  Query,
  DefaultValuePipe,
  ParseEnumPipe,
} from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { Language } from '../../../generated/prisma/client';

import { CategoriesService } from './categories.service';

@ApiTags('Food Categories')
@ApiBearerAuth()
@Controller('foods/categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  findAll(
    @Query(
      'language',
      new DefaultValuePipe(Language.KA),
      new ParseEnumPipe(Language),
    )
    language: Language,
  ) {
    return this.categoriesService.findAll(language);
  }
}
