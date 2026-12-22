import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { Language, NotificationCategory } from '../../../generated/prisma/enums';
export class NotificationQueryDto {
 @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100000) page = 1;
 @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
 @IsOptional() @IsEnum(NotificationCategory) category?: NotificationCategory;
 @IsOptional() @IsIn(['all','unread','archived']) filter: 'all'|'unread'|'archived' = 'all';
 @IsOptional() @IsEnum(Language) language: Language = Language.EN;
}
