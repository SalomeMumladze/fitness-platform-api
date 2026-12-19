import { IsEnum, IsISO8601, IsOptional } from 'class-validator';

import { ExerciseTrackingType } from '../../../../generated/prisma/enums';

export class ExerciseProgressQueryDto {
  @IsOptional()
  @IsEnum(ExerciseTrackingType)
  trackingType?: ExerciseTrackingType;

  @IsOptional()
  @IsISO8601({ strict: true })
  from?: string;

  @IsOptional()
  @IsISO8601({ strict: true })
  to?: string;
}
