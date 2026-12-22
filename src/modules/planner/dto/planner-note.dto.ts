import {
  IsEnum,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

import { Transform } from 'class-transformer';

import { PlannerNoteScope } from '../../../generated/prisma/enums';

import {
  MAX_PLANNER_NOTE_LENGTH,
  PLANNER_DATE_PATTERN,
} from '../constants/planner.constants';

export class PlannerNoteKeyDto {
  @IsEnum(PlannerNoteScope)
  scope!: PlannerNoteScope;

  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  date!: string;
}

export class UpsertPlannerNoteDto extends PlannerNoteKeyDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_PLANNER_NOTE_LENGTH)
  content!: string;
}

export class PlannerNotesQueryDto {
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  from!: string;

  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  to!: string;
}
