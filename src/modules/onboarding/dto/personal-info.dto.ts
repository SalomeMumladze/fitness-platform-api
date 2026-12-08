import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  Matches,
  Min,
  Max,
} from 'class-validator';

import {
  BiologicalSex,
  MeasurementSystem,
} from '../../../generated/prisma/enums';

export class PersonalInfoDto {
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Date of birth must use YYYY-MM-DD format.',
  })
  dateOfBirth!: string;

  @IsEnum(BiologicalSex)
  biologicalSex!: BiologicalSex;

  @IsEnum(MeasurementSystem)
  measurementSystem!: MeasurementSystem;

  @IsNumber({
    allowNaN: false,
    allowInfinity: false,
  })
  @IsPositive()
  height!: number;

  @IsNumber({
    allowNaN: false,
    allowInfinity: false,
  })
  @IsPositive()
  weight!: number;

  @IsOptional()
  @IsNumber({
    allowNaN: false,
    allowInfinity: false,
  })
  @Min(0.1)
  @Max(99.9)
  bodyFatPercentage?: number | null;
}
