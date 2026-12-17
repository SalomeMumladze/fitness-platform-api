import {
  Controller,
  Put,
  Delete,
  Param,
  ParseUUIDPipe,
  ParseEnumPipe,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

import { STORAGE_LIMITS } from 'src/modules/storage/storage.constants';

import {
  ExerciseMediaManagementService,
  EditableExerciseMediaType,
} from '../management/exercise-media-management.service';

import type { ExerciseActor } from '../types/exercise-management.types';

@ApiTags('Custom Exercise Media')
@ApiBearerAuth()
@Controller('exercises/custom/:id/media')
export class CustomExerciseMediaController {
  constructor(private readonly mediaService: ExerciseMediaManagementService) {}

  @Put(':type')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: STORAGE_LIMITS.VIDEO,
        files: 1,
        fields: 0,
      },
    }),
  )
  upload(
    @CurrentUser() actor: ExerciseActor,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('type', new ParseEnumPipe(EditableExerciseMediaType))
    type: EditableExerciseMediaType,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.mediaService.upload(
      {
        actor,
        scope: 'CUSTOM',
      },
      id,
      type,
      file,
    );
  }

  @Delete(':type')
  remove(
    @CurrentUser() actor: ExerciseActor,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('type', new ParseEnumPipe(EditableExerciseMediaType))
    type: EditableExerciseMediaType,
  ) {
    return this.mediaService.remove(
      {
        actor,
        scope: 'CUSTOM',
      },
      id,
      type,
    );
  }
}
