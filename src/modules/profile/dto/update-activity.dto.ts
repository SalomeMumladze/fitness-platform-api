import {
  IsEnum,
  IsInt,
  IsOptional,
  ValidateIf,
  Min,
  Max,
} from 'class-validator';

import { ActivityLevel } from '../../../generated/prisma/enums';

export class UpdateActivityDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(ActivityLevel)
  activityLevel?: ActivityLevel;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  dailySteps?: number | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(7)
  currentWorkoutsPerWeek?: number;
}
