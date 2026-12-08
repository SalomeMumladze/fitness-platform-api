import { IsOptional, IsString, Length, Matches } from 'class-validator';

export class UpdateAccountInfoDto {
  @IsOptional()
  @IsString()
  @Length(1, 50)
  @Matches(/\S/)
  firstName?: string;

  @IsOptional()
  @IsString()
  @Length(1, 50)
  @Matches(/\S/)
  lastName?: string;
}
