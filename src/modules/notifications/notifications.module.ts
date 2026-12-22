import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { NotificationsController } from './controllers/notifications.controller';
import { NotificationsGateway } from './gateways/notifications.gateway';
import { NotificationsService } from './services/notifications.service';
import { NotificationSettingsService } from './services/notification-settings.service';
@Module({imports:[JwtModule.registerAsync({inject:[ConfigService],useFactory:(config:ConfigService)=>({secret:config.getOrThrow<string>('JWT_ACCESS_SECRET')})})],controllers:[NotificationsController],providers:[NotificationsGateway,NotificationsService,NotificationSettingsService],exports:[NotificationsService]})
export class NotificationsModule {}
