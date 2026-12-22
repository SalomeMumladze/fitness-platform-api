import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import type { Prisma } from '../../../generated/prisma/client';
import { NotificationsGateway } from '../gateways/notifications.gateway';
import type { CreateNotificationInput } from '../types/notification.types';
import type { NotificationQueryDto } from '../dto/notification-query.dto';
@Injectable()
export class NotificationsService {
 private readonly logger = new Logger(NotificationsService.name);
 constructor(private readonly prisma: PrismaService, private readonly gateway: NotificationsGateway) {}
 private visible(userId: string): Prisma.NotificationWhereInput { return {userId, archivedAt:null, OR:[{expiresAt:null},{expiresAt:{gt:new Date()}}]}; }
 async createInTransaction(tx: Prisma.TransactionClient, input: CreateNotificationInput) {
  const {translations, ...data} = input;
  const pref = await tx.notificationPreference.findUnique({where:{userId_category:{userId:data.userId,category:data.category}}});
  if (pref?.inAppEnabled === false && !['SECURITY','SYSTEM'].includes(data.category)) return null;
  if (data.deduplicationKey) {
   const existing = await tx.notification.findUnique({where:{userId_deduplicationKey:{userId:data.userId,deduplicationKey:data.deduplicationKey}}});
   if (existing) return null;
  }
  return tx.notification.create({data:{...data, translations:translations?.length ? {create:translations}:undefined},include:{translations:true}});
 }
 async create(input: CreateNotificationInput) {
  const item = await this.prisma.$transaction(tx=>this.createInTransaction(tx,input));
  if(item) await this.publishCreated(item.userId,item.id);
  return item;
 }
 async publishCreated(userId:string,id:string) { await this.emit(userId,'notification:created',{id}); }
 private async emit(userId:string,event:string,payload:unknown) { try { await this.gateway.publish(userId,event,payload); } catch(error) { this.logger.warn(`Live delivery failed: ${String(error)}`); } }
 async unreadCount(userId:string) { return {unreadCount:await this.prisma.notification.count({where:{...this.visible(userId),readAt:null}})}; }
 async findAll(userId:string,q:NotificationQueryDto) {
  const where: Prisma.NotificationWhereInput = {...this.visible(userId), ...(q.category?{category:q.category}:{}), ...(q.filter==='unread'?{readAt:null}:{}), ...(q.filter==='archived'?{archivedAt:{not:null}}:{})};
  const [rows,total,count] = await Promise.all([this.prisma.notification.findMany({where,orderBy:[{createdAt:'desc'},{id:'desc'}],skip:(q.page-1)*q.limit,take:q.limit,include:{translations:true}}),this.prisma.notification.count({where}),this.unreadCount(userId)]);
  return {items:rows.map(({translations,...row})=>{const t=translations.find(x=>x.language===q.language);return {...row,title:t?.title??row.title,message:t?.message??row.message};}),total,page:q.page,limit:q.limit,...count};
 }
 async findOne(userId:string,id:string) { const item=await this.prisma.notification.findFirst({where:{userId,id},include:{translations:true}});if(!item)throw new NotFoundException('Notification not found');return item; }
 async update(userId:string,id:string,data:Prisma.NotificationUpdateManyMutationInput) { const r=await this.prisma.notification.updateMany({where:{userId,id},data});if(!r.count)throw new NotFoundException('Notification not found');await this.emit(userId,'notification:updated',{id});return {id}; }
 async readAll(userId:string) {const r=await this.prisma.notification.updateMany({where:{...this.visible(userId),readAt:null},data:{readAt:new Date()}});await this.emit(userId,'notification:updated',{});return {updatedCount:r.count};}
 async remove(userId:string,id:string) {const r=await this.prisma.notification.deleteMany({where:{userId,id}});if(!r.count)throw new NotFoundException('Notification not found');await this.emit(userId,'notification:deleted',{id});return {id};}
}
