import {
  Controller,
  Get,
  Query,
  DefaultValuePipe,
  ParseEnumPipe,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { Language } from '../../generated/prisma/client';
import { EquipmentService } from './equipment.service';

@ApiTags('Exercise Equipment')
@Controller('exercises/equipment')
export class EquipmentController {
  constructor(private readonly equipmentService: EquipmentService) {}

  @Get()
  findAll(
    @Query(
      'language',
      new DefaultValuePipe(Language.KA),
      new ParseEnumPipe(Language),
    )
    language: Language,
  ) {
    return this.equipmentService.findAll(language);
  }
}
