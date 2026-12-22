import { IsBooleanString, IsOptional } from 'class-validator';

export class PlannerReminderQueryDto {
  @IsOptional()
  @IsBooleanString()
  unreadOnly?: string;
}
