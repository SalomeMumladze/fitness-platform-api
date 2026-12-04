import {
  IsEnum,
  IsInt,
  IsIn,
  IsOptional,
  IsArray,
  IsString,
  ArrayUnique,
  ArrayMaxSize,
  Min,
  Max,
} from 'class-validator';

import { WorkoutLocation, Weekday } from '../../../generated/prisma/enums';

export class WorkoutScheduleDto {
  @IsOptional()
  @IsEnum(WorkoutLocation)
  location?: WorkoutLocation | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(7)
  daysPerWeek?: number | null;

  @IsOptional()
  @IsIn([15, 30, 45, 60, 90])
  duration?: number | null;

  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(7)
  @IsEnum(Weekday, { each: true })
  preferredDays!: Weekday[];

  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(15)
  @IsString({ each: true })
  equipment!: string[];
}
