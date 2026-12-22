import { Injectable, BadRequestException } from '@nestjs/common';
import { NotificationCategory } from '../../../generated/prisma/enums';
import { PrismaService } from '../../../prisma/prisma.service';
import type { UpdateNotificationSettingsDto } from '../dto/update-notification-settings.dto';
@Injectable()
export class NotificationSettingsService {
 constructor(private readonly prisma:PrismaService) {}
 async findAll(userId:string) {const rows=await this.prisma.notificationPreference.findMany({where:{userId}});return Object.values(NotificationCategory).map(category=>({category,inAppEnabled:rows.find(x=>x.category===category)?.inAppEnabled??true,required:['SYSTEM','SECURITY'].includes(category)}));}
 async update(userId:string,dto:UpdateNotificationSettingsDto) {if(!dto.inAppEnabled&&['SYSTEM','SECURITY'].includes(dto.category))throw new BadRequestException('Required notification category');return this.prisma.notificationPreference.upsert({where:{userId_category:{userId,category:dto.category}},create:{userId,...dto},update:{inAppEnabled:dto.inAppEnabled}});}
}
