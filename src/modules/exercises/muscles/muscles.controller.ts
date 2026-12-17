import {
  Controller,
  Get,
  Query,
  DefaultValuePipe,
  ParseEnumPipe,
} from '@nestjs/common';

import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { Language } from 'src/generated/prisma/client';

import { MusclesService } from './muscles.service';
import { MuscleLevel } from './muscle-level';

@ApiTags('Exercise Muscles')
@ApiBearerAuth()
@Controller('exercises/muscles')
export class MusclesController {
  constructor(private readonly musclesService: MusclesService) {}

  @Get()
  findAll(
    @Query(
      'language',
      new DefaultValuePipe(Language.KA),
      new ParseEnumPipe(Language),
    )
    language: Language,

    @Query(
      'level',
      new DefaultValuePipe(MuscleLevel.ALL),
      new ParseEnumPipe(MuscleLevel),
    )
    level: MuscleLevel,
  ) {
    return this.musclesService.findAll(language, level);
  }

  @Get('hierarchy')
  findHierarchy(
    @Query(
      'language',
      new DefaultValuePipe(Language.KA),
      new ParseEnumPipe(Language),
    )
    language: Language,
  ) {
    return this.musclesService.findHierarchy(language);
  }
}
