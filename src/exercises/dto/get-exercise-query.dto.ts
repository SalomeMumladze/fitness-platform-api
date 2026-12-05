import { IsEnum } from 'class-validator';

import { Language } from '../../generated/prisma/client';

export class GetExerciseQueryDto {
  @IsEnum(Language)
  language: Language = Language.KA;
}
