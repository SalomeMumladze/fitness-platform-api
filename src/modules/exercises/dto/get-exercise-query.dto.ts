import { IsEnum } from 'class-validator';

import { Language } from 'src/generated/prisma/enums';

export class GetExerciseQueryDto {
  @IsEnum(Language)
  language: Language = Language.KA;
}
