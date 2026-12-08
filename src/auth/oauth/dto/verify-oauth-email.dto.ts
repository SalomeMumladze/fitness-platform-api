import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class VerifyOAuthEmailDto {
  @ApiProperty({
    description: 'OAuth email verification token',
    minLength: 64,
    maxLength: 64,
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-f0-9]{64}$/, {
    message: 'Invalid verification token format.',
  })
  token!: string;
}
