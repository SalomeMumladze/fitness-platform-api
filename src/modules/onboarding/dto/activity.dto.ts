import { IsEnum, IsInt, IsOptional, Min, Max } from 'class-validator';

import { ActivityLevel } from '../../../generated/prisma/enums';

export class ActivityDto {
  @IsEnum(ActivityLevel)
  level!: ActivityLevel;

  @IsOptional()
  @IsInt()
  @Min(0)
  dailySteps?: number | null;

  @IsInt()
  @Min(0)
  @Max(7)
  currentWorkoutsPerWeek!: number;
}
