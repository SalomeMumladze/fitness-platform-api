import {
  Controller,
  Post,
  Param,
  ParseUUIDPipe,
  UploadedFiles,
  UseInterceptors,
  UseGuards,
} from '@nestjs/common';

import { FileFieldsInterceptor } from '@nestjs/platform-express';

import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { AdminGuard } from 'src/auth/guards/admin.guard';

import { STORAGE_LIMITS } from 'src/modules/storage/storage.constants';

import { ExerciseMediaService } from '../services/exercise-media.service';

import type { ExerciseMediaFiles } from '../types/exercise-media.types';

@ApiTags('Exercise Media')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('exercises/:exerciseId/media')
export class ExerciseMediaController {
  constructor(private readonly exerciseMediaService: ExerciseMediaService) {}

  @Post('upload')
  @ApiOperation({
    summary: 'Upload exercise thumbnail and video',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['thumbnail', 'video'],
      properties: {
        thumbnail: {
          type: 'string',
          format: 'binary',
        },
        video: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'thumbnail', maxCount: 1 },
        { name: 'video', maxCount: 1 },
      ],
      {
        limits: {
          fileSize: STORAGE_LIMITS.VIDEO,
          files: 2,
          fields: 0,
          parts: 3,
        },
      },
    ),
  )
  upload(
    @Param('exerciseId', ParseUUIDPipe)
    exerciseId: string,

    @UploadedFiles()
    files: ExerciseMediaFiles,
  ) {
    return this.exerciseMediaService.upload(exerciseId, files);
  }
}
