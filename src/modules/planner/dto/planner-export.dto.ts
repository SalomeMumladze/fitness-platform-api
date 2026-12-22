import { IsBooleanString, IsOptional } from 'class-validator';

import { PlannerQueryDto } from './planner-query.dto';

export class PlannerExportDto extends PlannerQueryDto {
  @IsOptional()
  @IsBooleanString()
  includeCompleted?: string;

  @IsOptional()
  @IsBooleanString()
  includeSkipped?: string;

  @IsOptional()
  @IsBooleanString()
  includeRestDays?: string;

  @IsOptional()
  @IsBooleanString()
  includeReminders?: string;
}
