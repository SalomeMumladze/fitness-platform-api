import {
  Controller,
  Get,
  Query,
  DefaultValuePipe,
  ParseEnumPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { Language } from '../../generated/prisma/client';
import { MusclesService } from './muscles.service';

@ApiTags('Exercise Muscles')
@ApiBearerAuth()
@Controller('exercises/muscles')
export class MusclesController {
  constructor(private readonly musclesService: MusclesService) {}

  // Return all muscles in the requested language.
  @Get()
  findAll(
    @Query(
      'language',
      new DefaultValuePipe(Language.KA),
      new ParseEnumPipe(Language),
    )
    language: Language,
  ) {
    return this.musclesService.findAll(language);
  }
}
