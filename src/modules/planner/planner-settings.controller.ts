import { Body, Controller, Get, Patch, Post } from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { PlannerSettingsService } from './services/planner-settings.service';

import { UpdatePlannerSettingsDto } from './dto/update-planner-settings.dto';

@ApiTags('Planner Settings')
@ApiBearerAuth()
@Controller('planner/settings')
export class PlannerSettingsController {
  constructor(private readonly settingsService: PlannerSettingsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get planner preferences',
  })
  getSettings(@CurrentUser('id') userId: string) {
    return this.settingsService.getSettings(userId);
  }

  @Patch()
  @ApiOperation({
    summary: 'Update planner preferences',
  })
  updateSettings(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdatePlannerSettingsDto,
  ) {
    return this.settingsService.updateSettings(userId, dto);
  }

  @Post('reset')
  @ApiOperation({
    summary: 'Restore default planner preferences',
  })
  resetSettings(@CurrentUser('id') userId: string) {
    return this.settingsService.resetSettings(userId);
  }
}
