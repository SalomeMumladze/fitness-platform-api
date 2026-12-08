import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  Min,
  Max,
} from 'class-validator';

import { FitnessGoal } from '../../../generated/prisma/enums';

export class UpdateFitnessGoalDto {
  @IsOptional()
  @IsEnum(FitnessGoal)
  goal?: FitnessGoal;

  @IsOptional()
  @IsNumber()
  @Min(30)
  @Max(350)
  targetWeightKg?: number | null;

  @IsOptional()
  @IsDateString({ strict: true })
  targetDate?: string | null;
}
