import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
} from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import type { AuthenticatedUser } from '../../auth/types/authenticated-user.type';

import { CompleteOnboardingDto } from './dto/complete-onboarding.dto';
import { SaveOnboardingDraftDto } from './dto/save-onboarding-draft.dto';

import { SkipOnboarding } from './decorators/skip-onboarding.decorator';

import { OnboardingService } from './onboarding.service';
import { OnboardingDraftService } from './services/onboarding-draft.service';

@ApiTags('Onboarding')
@ApiBearerAuth()
@SkipOnboarding()
@Controller('onboarding')
export class OnboardingController {
  constructor(
    private readonly onboardingService: OnboardingService,
    private readonly draftService: OnboardingDraftService,
  ) {}

  @Get('draft')
  @ApiOperation({ summary: 'Get onboarding progress' })
  getDraft(@CurrentUser() user: AuthenticatedUser) {
    return this.draftService.get(user.id);
  }

  @Patch('draft')
  @ApiOperation({ summary: 'Save onboarding progress' })
  saveDraft(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SaveOnboardingDraftDto,
  ) {
    return this.draftService.save(user.id, dto);
  }

  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Preview nutrition targets' })
  preview(@Body() dto: CompleteOnboardingDto) {
    return this.onboardingService.preview(dto);
  }

  @Post('complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete onboarding' })
  complete(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CompleteOnboardingDto,
  ) {
    return this.onboardingService.complete(user.id, dto);
  }

  @Get('status')
  @ApiOperation({ summary: 'Get onboarding status' })
  getStatus(@CurrentUser() user: AuthenticatedUser) {
    return this.onboardingService.getStatus(user.id);
  }
}