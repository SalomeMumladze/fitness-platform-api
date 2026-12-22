import type { Prisma } from '../../../generated/prisma/client';
import type { NotificationCategory, NotificationPriority, Language } from '../../../generated/prisma/enums';
export interface CreateNotificationInput {
 userId: string;
 category: NotificationCategory;
 type: string;
 priority?: NotificationPriority;
 title: string;
 message: string;
 actionType?: string;
 actionData?: Prisma.InputJsonValue;
 metadata?: Prisma.InputJsonValue;
 sourceType?: string;
 sourceId?: string;
 deduplicationKey?: string;
 expiresAt?: Date;
 translations?: { language: Language; title: string; message: string }[];
}
