import { IsISO8601 } from 'class-validator';

export class SessionVersionDto {
  @IsISO8601({ strict: true })
  updatedAt!: string;
}
