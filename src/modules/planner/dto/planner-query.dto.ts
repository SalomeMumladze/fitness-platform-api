import { IsString, Matches } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

import { PLANNER_DATE_PATTERN } from '../constants/planner.constants';

export class PlannerQueryDto {
  @ApiProperty({
    example: '2026-12-21',
  })
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  from!: string;

  @ApiProperty({
    example: '2026-12-28',
    description: 'Exclusive end date',
  })
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  to!: string;
}
