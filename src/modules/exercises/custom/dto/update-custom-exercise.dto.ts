import { PartialType } from '@nestjs/swagger';

import { CreateCustomExerciseDto } from './create-custom-exercise.dto';

export class UpdateCustomExerciseDto extends PartialType(
  CreateCustomExerciseDto,
  { skipNullProperties: false },
) {}
