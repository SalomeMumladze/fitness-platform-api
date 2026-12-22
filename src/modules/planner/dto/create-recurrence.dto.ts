import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  MAX_PLANNER_DESCRIPTION_LENGTH,
  MAX_RECURRENCE_INTERVAL,
  PLANNER_DATE_PATTERN,
} from '../constants/planner.constants';

export class CreateRecurrenceDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  routineId!: string;

  @ApiProperty({
    example: [1, 3, 5],
    description: 'ISO weekdays: Monday=1, Sunday=7',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(7)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(7, { each: true })
  weekdays!: number[];

  @ApiPropertyOptional({
    default: 1,
    description: 'Repeat every N weeks',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_RECURRENCE_INTERVAL)
  interval?: number;

  @ApiProperty({ example: '2026-12-28' })
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  startDate!: string;

  @ApiPropertyOptional({
    example: '2027-03-28',
  })
  @IsOptional()
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  endDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(MAX_PLANNER_DESCRIPTION_LENGTH)
  description?: string;
}
