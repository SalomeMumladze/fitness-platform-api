import { Transform } from 'class-transformer';

import {
  IsOptional,
  IsString,
  IsUUID,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

export class StartSessionDto {
  @IsOptional()
  @IsUUID()
  routineId?: string;

  @IsOptional()
  @IsUUID()
  plannerTaskId?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;
}
