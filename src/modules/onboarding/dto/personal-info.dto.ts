import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  Min,
  Max,
} from 'class-validator';

import {
  BiologicalSex,
  MeasurementSystem,
} from '../../../generated/prisma/enums';

export class PersonalInfoDto {
  @IsDateString({ strict: true })
  dateOfBirth!: string;

  @IsEnum(BiologicalSex)
  biologicalSex!: BiologicalSex;

  @IsEnum(MeasurementSystem)
  measurementSystem!: MeasurementSystem;

  @IsNumber()
  @IsPositive()
  height!: number;

  @IsNumber()
  @IsPositive()
  weight!: number;

  @IsOptional()
  @IsNumber()
  @Min(0.1)
  @Max(99.9)
  bodyFatPercentage?: number | null;
}
