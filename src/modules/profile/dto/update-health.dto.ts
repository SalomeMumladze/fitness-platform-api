import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  Max,
} from 'class-validator';

import { HealthAnswer } from '../../../generated/prisma/enums';

export class UpdateHealthDto {
  @IsOptional()
  @IsEnum(HealthAnswer)
  hasLimitations?: HealthAnswer;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  limitations?: string[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(24)
  sleepHours?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(15)
  waterIntakeLiters?: number | null;
}
