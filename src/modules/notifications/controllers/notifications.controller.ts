import { Controller, Get, Patch, Delete, Param, ParseUUIDPipe, Query, Body } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { NotificationsService } from '../services/notifications.service';
import { NotificationSettingsService } from '../services/notification-settings.service';
import { NotificationQueryDto } from '../dto/notification-query.dto';
import { UpdateNotificationSettingsDto } from '../dto/update-notification-settings.dto';
@ApiTags('Notifications') @ApiBearerAuth() @Controller('notifications')
export class NotificationsController {
 constructor(private readonly service:NotificationsService,private readonly settings:NotificationSettingsService){}
 @Get() list(@CurrentUser('id') u:string,@Query() q:NotificationQueryDto){return this.service.findAll(u,q);}
 @Get('unread-count') count(@CurrentUser('id') u:string){return this.service.unreadCount(u);}
 @Get('settings') preferences(@CurrentUser('id') u:string){return this.settings.findAll(u);}
 @Patch('settings') updatePreferences(@CurrentUser('id') u:string,@Body() dto:UpdateNotificationSettingsDto){return this.settings.update(u,dto);}
 @Patch('read-all') readAll(@CurrentUser('id') u:string){return this.service.readAll(u);}
 @Get(':id') one(@CurrentUser('id') u:string,@Param('id',ParseUUIDPipe) id:string){return this.service.findOne(u,id);}
 @Patch(':id/read') read(@CurrentUser('id') u:string,@Param('id',ParseUUIDPipe) id:string){return this.service.update(u,id,{readAt:new Date()});}
 @Patch(':id/unread') unread(@CurrentUser('id') u:string,@Param('id',ParseUUIDPipe) id:string){return this.service.update(u,id,{readAt:null});}
 @Patch(':id/archive') archive(@CurrentUser('id') u:string,@Param('id',ParseUUIDPipe) id:string){return this.service.update(u,id,{archivedAt:new Date()});}
 @Patch(':id/restore') restore(@CurrentUser('id') u:string,@Param('id',ParseUUIDPipe) id:string){return this.service.update(u,id,{archivedAt:null});}
 @Delete(':id') remove(@CurrentUser('id') u:string,@Param('id',ParseUUIDPipe) id:string){return this.service.remove(u,id);}
}
