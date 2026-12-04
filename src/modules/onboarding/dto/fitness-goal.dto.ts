import {
  IsEnum,
  IsNumber,
  IsPositive,
  IsOptional,
  IsDateString,
  IsArray,
  IsString,
  ArrayUnique,
  ArrayMaxSize,
  ValidateIf,
} from 'class-validator';

import { FitnessGoal } from '../../../generated/prisma/enums';

export class FitnessGoalDto {
  @IsEnum(FitnessGoal)
  goal!: FitnessGoal;

  @ValidateIf(
    (dto: FitnessGoalDto) =>
      dto.goal === FitnessGoal.LOSE_WEIGHT ||
      dto.goal === FitnessGoal.GAIN_WEIGHT ||
      dto.targetWeight != null,
  )
  @IsNumber()
  @IsPositive()
  targetWeight?: number | null;

  @IsOptional()
  @IsDateString({ strict: true })
  targetDate?: string | null;

  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  focusAreas!: string[];
}
