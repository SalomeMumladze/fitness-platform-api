import { IsBoolean, IsEnum } from 'class-validator';
import { NotificationCategory } from '../../../generated/prisma/enums';
export class UpdateNotificationSettingsDto {
 @IsEnum(NotificationCategory) category!: NotificationCategory;
 @IsBoolean() inAppEnabled!: boolean;
}
