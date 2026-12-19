import {
  IsInt,
  IsOptional,
  Min,
  Max,
} from 'class-validator';

import { UpdateSessionDto } from './update-session.dto';

export class UpdateSessionHistoryDto extends UpdateSessionDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(604800)
  durationSeconds?: number;
}