import { Controller, Get, Post, HttpCode, HttpStatus } from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { NutritionTargetsService } from './services/nutrition-targets.service';

@ApiTags('Nutrition')
@ApiBearerAuth()
@Controller('nutrition')
export class NutritionController {
  constructor(
    private readonly nutritionTargetsService: NutritionTargetsService,
  ) {}

  @Get('targets')
  @ApiOperation({
    summary: 'Get current nutrition targets',
  })
  getTargets(@CurrentUser('id') userId: string) {
    return this.nutritionTargetsService.getTargets(userId);
  }

  @Post('targets/recalculate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Recalculate nutrition targets',
  })
  recalculate(@CurrentUser('id') userId: string) {
    return this.nutritionTargetsService.recalculate(userId);
  }
}
