import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  Matches,
  Min,
  Max,
} from 'class-validator';

import {
  BiologicalSex,
  MeasurementSystem,
} from '../../../generated/prisma/enums';

export class UpdatePersonalInfoDto {
  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  dateOfBirth?: string;

  @IsOptional()
  @IsEnum(BiologicalSex)
  biologicalSex?: BiologicalSex;

  @IsOptional()
  @IsEnum(MeasurementSystem)
  measurementSystem?: MeasurementSystem;

  @IsOptional()
  @IsNumber()
  @Min(100)
  @Max(250)
  heightCm?: number;

  @IsOptional()
  @IsNumber()
  @Min(30)
  @Max(350)
  weightKg?: number;

  @IsOptional()
  @IsNumber()
  @Min(0.1)
  @Max(99.9)
  bodyFatPercentage?: number | null;
}
