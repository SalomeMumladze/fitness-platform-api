import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { PlannerReminderService } from './services/planner-reminder.service';

import { PlannerReminderQueryDto } from './dto/planner-reminder-query.dto';

@ApiTags('Planner Reminders')
@ApiBearerAuth()
@Controller('planner/reminders')
export class PlannerRemindersController {
  constructor(private readonly reminderService: PlannerReminderService) {}

  @Get()
  @ApiOperation({
    summary: 'Get planner notifications',
  })
  findAll(
    @CurrentUser('id') userId: string,
    @Query() query: PlannerReminderQueryDto,
  ) {
    return this.reminderService.findNotifications(
      userId,
      query.unreadOnly === 'true' || query.unreadOnly === '1',
    );
  }

  @Patch('read-all')
  @ApiOperation({
    summary: 'Mark all planner notifications as read',
  })
  markAllAsRead(@CurrentUser('id') userId: string) {
    return this.reminderService.markAllAsRead(userId);
  }

  @Patch(':id/read')
  @ApiOperation({
    summary: 'Mark a planner notification as read',
  })
  markAsRead(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.reminderService.markAsRead(userId, id);
  }
}
