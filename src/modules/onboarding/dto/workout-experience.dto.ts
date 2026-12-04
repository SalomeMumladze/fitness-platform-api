import {
  IsBoolean,
  IsEnum,
  IsArray,
  IsString,
  ArrayUnique,
  ArrayMaxSize,
  ValidateIf,
} from 'class-validator';

import { FitnessExperience } from '../../../generated/prisma/enums';

export class WorkoutExperienceDto {
  @IsBoolean()
  wantsWorkoutPlan!: boolean;

  @ValidateIf(
    (dto: WorkoutExperienceDto) =>
      dto.wantsWorkoutPlan || dto.experience != null,
  )
  @IsEnum(FitnessExperience)
  experience?: FitnessExperience | null;

  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  preferredTypes!: string[];
}
