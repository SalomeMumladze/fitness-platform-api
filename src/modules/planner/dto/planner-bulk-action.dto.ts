import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsUUID,
  IsString,
  Matches,
  ValidateIf,
} from 'class-validator';

import {
  MAX_PLANNER_BULK_TASKS,
  PLANNER_DATE_PATTERN,
} from '../constants/planner.constants';

export enum PlannerBulkAction {
  MOVE = 'MOVE',
  DUPLICATE = 'DUPLICATE',
  SKIP = 'SKIP',
  RESTORE = 'RESTORE',
  DELETE = 'DELETE',
}

export class PlannerBulkActionDto {
  @IsEnum(PlannerBulkAction)
  action!: PlannerBulkAction;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_PLANNER_BULK_TASKS)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  taskIds!: string[];

  @ValidateIf(
    (dto: PlannerBulkActionDto) =>
      dto.action === PlannerBulkAction.MOVE ||
      dto.action === PlannerBulkAction.DUPLICATE ||
      dto.targetDate !== undefined,
  )
  @IsString()
  @Matches(PLANNER_DATE_PATTERN)
  targetDate?: string;
}
