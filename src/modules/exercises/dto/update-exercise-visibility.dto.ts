import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateExerciseVisibilityDto {
  @ApiProperty({
    example: false,
  })
  @IsBoolean()
  isActive!: boolean;
}
