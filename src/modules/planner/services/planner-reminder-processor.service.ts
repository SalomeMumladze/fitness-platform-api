import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../../prisma/prisma.service';
import { NotificationsService } from '../../notifications/services/notifications.service';
@Injectable()
export class PlannerReminderProcessorService {
 private processing=false;
 private readonly logger=new Logger(PlannerReminderProcessorService.name);
 constructor(private readonly prisma:PrismaService,private readonly notifications:NotificationsService){}
 @Cron('*/10 * * * * *')
 async processDueReminders():Promise<void>{
  if(this.processing)return;this.processing=true;
  try {
   const now=new Date();
   const rows=await this.prisma.plannerReminder.findMany({where:{status:'PENDING',scheduledAt:{lte:now}},orderBy:[{scheduledAt:'asc'},{id:'asc'}],take:200,select:{id:true}});
   for(const {id} of rows){try{
    const item=await this.prisma.$transaction(async tx=>{
     const r=await tx.plannerReminder.findUnique({where:{id},include:{task:{include:{user:{include:{plannerSettings:true}},programEnrollment:true}}}});
     if(!r||r.status!=='PENDING'||r.scheduledAt>now)return null;
     const t=r.task;
     const eligible=t.type==='WORKOUT'&&t.status==='PENDING'&&t.user.isActive&&t.user.plannerSettings?.remindersEnabled!==false&&(!t.programEnrollment||t.programEnrollment.status==='ACTIVE');
     const claim=await tx.plannerReminder.updateMany({where:{id,status:'PENDING',scheduledAt:r.scheduledAt},data:eligible?{status:'SENT',sentAt:now,lastAttemptAt:now,attempts:{increment:1},lockedUntil:null}:{status:'CANCELLED',lockedUntil:null}});
     if(!claim.count||!eligible)return null;
     return this.notifications.createInTransaction(tx,{userId:t.userId,category:'WORKOUT',type:'WORKOUT_REMINDER',title:'Workout reminder',message:r.minutesBefore===0?`It's time for ${t.title}.`:`${t.title} is scheduled for ${t.scheduledTime??''}.`,actionType:'OPEN_PLANNER',actionData:{taskId:t.id,date:t.scheduledDate.toISOString().slice(0,10)},sourceType:'PLANNER_REMINDER',sourceId:r.id,deduplicationKey:`planner:${r.id}:${r.scheduledAt.toISOString()}`,translations:[{language:'KA',title:'ვარჯიშის შეხსენება',message:r.minutesBefore===0?`ვარჯიშის დროა: ${t.title}.`:`${t.title} დაგეგმილია ${t.scheduledTime??''}-ზე.`}]});
    });
    if(item)await this.notifications.publishCreated(item.userId,item.id);
   }catch(error){this.logger.error(`Reminder ${id} failed: ${String(error)}`);}}
  }finally{this.processing=false;}
 }
}
