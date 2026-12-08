import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import { randomUUID } from 'node:crypto';
import { mkdir, unlink } from 'node:fs/promises';
import { join, basename } from 'node:path';

import sharp from 'sharp';

import { PrismaService } from '../../../../prisma/prisma.service';

const UPLOAD_DIRECTORY = join(process.cwd(), 'uploads', 'foods');

const ALLOWED_FORMATS = ['jpeg', 'png', 'webp'];

@Injectable()
export class CustomFoodImagesService {
  private readonly logger = new Logger(CustomFoodImagesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  // Ensure that the food belongs to the current user.
  private async findOwnedFood(userId: string, foodId: string) {
    const food = await this.prisma.food.findFirst({
      where: {
        id: foodId,
        ownerId: userId,
        isActive: true,
      },
      select: {
        id: true,
        imageUrl: true,
      },
    });

    if (!food) {
      throw new NotFoundException('Custom food not found.');
    }

    return food;
  }

  // Remove only locally managed food images.
  private async removeFile(imageUrl: string | null) {
    if (!imageUrl) return;

    try {
      const url = new URL(imageUrl);
      const filename = basename(url.pathname);

      if (
        url.pathname !== `/uploads/foods/${filename}` ||
        !/^[a-f0-9-]{36}\.webp$/i.test(filename)
      ) {
        return;
      }

      await unlink(join(UPLOAD_DIRECTORY, filename));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        this.logger.warn('Failed to remove food image.');
      }
    }
  }

  // Upload and optimize a custom food image.
  async upload(userId: string, foodId: string, file: Express.Multer.File) {
    const food = await this.findOwnedFood(userId, foodId);

    if (!file?.buffer?.length) {
      throw new BadRequestException('Image is required.');
    }

    const appUrl = this.config
      .getOrThrow<string>('APP_URL')
      .replace(/\/+$/, '');

    const filename = `${randomUUID()}.webp`;
    const filePath = join(UPLOAD_DIRECTORY, filename);
    const imageUrl = `${appUrl}/uploads/foods/${filename}`;

    let imageBuffer: Buffer;

    try {
      const image = sharp(file.buffer, {
        limitInputPixels: 25_000_000,
      });

      const metadata = await image.metadata();

      if (!metadata.format || !ALLOWED_FORMATS.includes(metadata.format)) {
        throw new Error('Unsupported image format.');
      }

      imageBuffer = await image
        .rotate()
        .resize(800, 800, {
          fit: 'cover',
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toBuffer();
    } catch {
      throw new BadRequestException('Invalid image file.');
    }

    await mkdir(UPLOAD_DIRECTORY, { recursive: true });

    try {
      await sharp(imageBuffer).toFile(filePath);

      const result = await this.prisma.food.updateMany({
        where: {
          id: foodId,
          ownerId: userId,
          isActive: true,
          imageUrl: food.imageUrl,
        },
        data: { imageUrl },
      });

      if (!result.count) {
        throw new ConflictException(
          'Food image has changed. Please try again.',
        );
      }
    } catch (error) {
      await this.removeFile(imageUrl);
      throw error;
    }

    await this.removeFile(food.imageUrl);

    return {
      id: foodId,
      imageUrl,
    };
  }

  // Remove the current food image.
  async remove(userId: string, foodId: string) {
    const food = await this.findOwnedFood(userId, foodId);

    const result = await this.prisma.food.updateMany({
      where: {
        id: foodId,
        ownerId: userId,
        isActive: true,
        imageUrl: food.imageUrl,
      },
      data: {
        imageUrl: null,
      },
    });

    if (!result.count) {
      throw new ConflictException('Food image has changed. Please try again.');
    }

    await this.removeFile(food.imageUrl);

    return {
      id: foodId,
      imageUrl: null,
    };
  }
}
