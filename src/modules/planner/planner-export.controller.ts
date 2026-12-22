import { Controller, Get, Query, StreamableFile } from '@nestjs/common';

import { ApiBearerAuth, ApiProduces, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../auth/decorators/current-user.decorator';

import { PlannerExportDto } from './dto/planner-export.dto';

import { PlannerExportService } from './services/planner-export.service';

@ApiTags('Planner Export')
@ApiBearerAuth()
@Controller('planner/export')
export class PlannerExportController {
  constructor(private readonly service: PlannerExportService) {}

  @Get('calendar')
  @ApiProduces('text/calendar')
  async exportCalendar(
    @CurrentUser('id') userId: string,
    @Query() query: PlannerExportDto,
  ): Promise<StreamableFile> {
    const result = await this.service.exportCalendar(userId, query);

    return new StreamableFile(
      Buffer.from(result.content, 'utf8'),

      {
        type: 'text/calendar; charset=utf-8',

        disposition: `attachment; filename="${result.filename}"`,
      },
    );
  }
}
