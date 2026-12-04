import {
  IsEnum,
  IsArray,
  IsString,
  IsOptional,
  IsNumber,
  ArrayUnique,
  ArrayMaxSize,
  MaxLength,
  Min,
  Max,
} from 'class-validator';

import { HealthAnswer } from '../../../generated/prisma/enums';

export class HealthDto {
  @IsEnum(HealthAnswer)
  hasLimitations!: HealthAnswer;

  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  limitations!: string[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(24)
  sleepHours?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  waterIntake?: number | null;
}
