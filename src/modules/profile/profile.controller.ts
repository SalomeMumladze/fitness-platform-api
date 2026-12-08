import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { ProfileService } from './profile.service';

import { UpdateAccountInfoDto } from './dto/pdate-account-info.dto';
import { UpdatePersonalInfoDto } from './dto/update-personal-info.dto';
import { UpdateFitnessGoalDto } from './dto/update-fitness-goal.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';
import { UpdateWorkoutPreferencesDto } from './dto/update-workout-preferences.dto';
import { UpdateNutritionPreferencesDto } from './dto/update-nutrition-preferences.dto';
import { UpdateHealthDto } from './dto/update-health.dto';
import { Delete, Post, UploadedFile, UseInterceptors } from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiBody } from '@nestjs/swagger';
import { memoryStorage } from 'multer';

import { AvatarService } from './services/avatar.service';

@ApiTags('Profile')
@ApiBearerAuth()
@Controller('users/profile')
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly avatarService: AvatarService,
  ) {}

  @Get()
  getProfile(@CurrentUser('id') userId: string) {
    return this.profileService.getProfile(userId);
  }

  @Get('metrics')
  getMetrics(@CurrentUser('id') userId: string) {
    return this.profileService.getMetrics(userId);
  }

  @Patch('account-info')
  updateAccountInfo(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateAccountInfoDto,
  ) {
    return this.profileService.updateAccountInfo(userId, dto);
  }

  @Patch('personal-info')
  updatePersonalInfo(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdatePersonalInfoDto,
  ) {
    return this.profileService.updatePersonalInfo(userId, dto);
  }

  @Patch('fitness-goal')
  updateFitnessGoal(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateFitnessGoalDto,
  ) {
    return this.profileService.updateFitnessGoal(userId, dto);
  }

  @Patch('activity')
  updateActivity(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateActivityDto,
  ) {
    return this.profileService.updateActivity(userId, dto);
  }

  @Patch('workout-preferences')
  updateWorkoutPreferences(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateWorkoutPreferencesDto,
  ) {
    return this.profileService.updateWorkoutPreferences(userId, dto);
  }

  @Patch('nutrition-preferences')
  updateNutritionPreferences(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateNutritionPreferencesDto,
  ) {
    return this.profileService.updateNutritionPreferences(userId, dto);
  }

  @Patch('health')
  updateHealth(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateHealthDto,
  ) {
    return this.profileService.updateHealth(userId, dto);
  }

  @Post('avatar')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['avatar'],
      properties: {
        avatar: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: memoryStorage(),
      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
      },
    }),
  )
  uploadAvatar(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.avatarService.upload(userId, file);
  }

  @Delete('avatar')
  removeAvatar(@CurrentUser('id') userId: string) {
    return this.avatarService.remove(userId);
  }
}
