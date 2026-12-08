import {
  Controller,
  Post,
  Delete,
  Param,
  UploadedFile,
  UseInterceptors,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import { ApiTags, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';

import { memoryStorage } from 'multer';

import { CurrentUser } from '../../../../auth/decorators/current-user.decorator';

import { CustomFoodImagesService } from './custom-food-images.service';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@ApiTags('Custom Food Images')
@ApiBearerAuth()
@Controller('foods/custom/:foodId/image')
export class CustomFoodImagesController {
  constructor(private readonly imagesService: CustomFoodImagesService) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: memoryStorage(),

      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
      },

      fileFilter: (_request, file, callback) => {
        if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
          return callback(
            new BadRequestException(
              'Only JPEG, PNG and WEBP images are allowed.',
            ),
            false,
          );
        }

        callback(null, true);
      },
    }),
  )
  upload(
    @CurrentUser('id') userId: string,
    @Param('foodId', ParseUUIDPipe) foodId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.imagesService.upload(userId, foodId, file);
  }

  @Delete()
  remove(
    @CurrentUser('id') userId: string,
    @Param('foodId', ParseUUIDPipe) foodId: string,
  ) {
    return this.imagesService.remove(userId, foodId);
  }
}
