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
  CustomExerciseMediaService,
  CustomExerciseMediaType,
} from './custom-exercise-media.service';

@ApiTags('Custom Exercise Media')
@ApiBearerAuth()
@Controller('exercises/custom/:id/media')
export class CustomExerciseMediaController {
  constructor(private readonly mediaService: CustomExerciseMediaService) {}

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
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('type', new ParseEnumPipe(CustomExerciseMediaType))
    type: CustomExerciseMediaType,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.mediaService.upload(userId, id, type, file);
  }

  @Delete(':type')
  remove(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('type', new ParseEnumPipe(CustomExerciseMediaType))
    type: CustomExerciseMediaType,
  ) {
    return this.mediaService.remove(userId, id, type);
  }
}
