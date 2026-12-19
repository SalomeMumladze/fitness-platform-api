import { IsEnum, IsOptional } from 'class-validator';

import { Language } from '../../../../generated/prisma/enums';

export class RoutineQueryDto {
  @IsOptional()
  @IsEnum(Language)
  language: Language = Language.KA;
}
