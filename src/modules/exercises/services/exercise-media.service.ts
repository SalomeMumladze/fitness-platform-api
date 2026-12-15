import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';

import { randomUUID } from 'node:crypto';

import { Prisma, ExerciseMediaType } from 'src/generated/prisma/client';

import { PrismaService } from 'src/prisma/prisma.service';

import { StorageService } from 'src/modules/storage/storage.service';

import {
  STORAGE_FOLDERS,
  STORAGE_LIMITS,
  STORAGE_CONTENT_TYPES,
} from 'src/modules/storage/storage.constants';

import type { ExerciseMediaFiles } from '../types/exercise-media.types';

@Injectable()
export class ExerciseMediaService {
  private readonly logger = new Logger(ExerciseMediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async upload(exerciseId: string, files: ExerciseMediaFiles) {
    const thumbnail = files?.thumbnail?.[0];
    const video = files?.video?.[0];

    if (!thumbnail || !video) {
      throw new BadRequestException('Thumbnail and video are required.');
    }

    this.validateFiles(thumbnail, video);

    const exercise = await this.prisma.exercise.findUnique({
      where: { id: exerciseId },
      select: {
        id: true,
        slug: true,
      },
    });

    if (!exercise) {
      throw new NotFoundException('Exercise not found.');
    }

    const directory = [
      STORAGE_FOLDERS.EXERCISES,
      exercise.slug,
      randomUUID(),
    ].join('/');

    const uploadedKeys: string[] = [];

    const oldKeys: string[] = [];

    const media = await (async () => {
      try {
        const image = await this.storage.uploadImage({
          key: `${directory}/thumbnail.webp`,
          body: thumbnail.buffer,
        });

        uploadedKeys.push(image.key);

        const animation = await this.storage.uploadVideo(
          `${directory}/demonstration.mp4`,
          video.buffer,
        );

        uploadedKeys.push(animation.key);

        return await this.prisma.$transaction(
          async (tx) => {
            const existing = await tx.exerciseMedia.findFirst({
              where: {
                exerciseId,
                type: ExerciseMediaType.VIDEO,
                isPrimary: true,
                language: null,
              },
              orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
            });

            const data = {
              url: animation.url,
              thumbnailUrl: image.url,
              duration: null,
              language: null,
              sortOrder: 0,
              isPrimary: true,
            };

            if (existing) {
              oldKeys.push(
                ...this.getOwnedMediaKeys(exercise.slug, [
                  existing.url,
                  existing.thumbnailUrl,
                ]),
              );

              return tx.exerciseMedia.update({
                where: { id: existing.id },
                data: {
                  ...data,
                  sourceUrl: null,
                  license: null,
                  attribution: null,
                },
              });
            }

            return tx.exerciseMedia.create({
              data: {
                exerciseId,
                type: ExerciseMediaType.VIDEO,
                ...data,
              },
            });
          },
          {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          },
        );
      } catch (error) {
        await this.cleanup(uploadedKeys);

        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2034'
        ) {
          throw new ConflictException(
            'Exercise media was updated concurrently. Please try again.',
          );
        }

        throw error;
      }
    })();

    await this.cleanup(oldKeys);

    return media;
  }

  private validateFiles(
    thumbnail: Express.Multer.File,
    video: Express.Multer.File,
  ): void {
    const allowedImages: string[] = [
      STORAGE_CONTENT_TYPES.JPEG,
      STORAGE_CONTENT_TYPES.PNG,
      STORAGE_CONTENT_TYPES.WEBP,
    ];

    if (!allowedImages.includes(thumbnail.mimetype)) {
      throw new BadRequestException(
        'Only JPEG, PNG and WebP images are supported.',
      );
    }

    if (!thumbnail.buffer?.length || thumbnail.size > STORAGE_LIMITS.IMAGE) {
      throw new BadRequestException('Image must not exceed 10 MB.');
    }

    if (video.mimetype !== STORAGE_CONTENT_TYPES.MP4) {
      throw new BadRequestException('Only MP4 videos are supported.');
    }

    if (!video.buffer?.length || video.size > STORAGE_LIMITS.VIDEO) {
      throw new BadRequestException('Video must not exceed 50 MB.');
    }

    if (video.buffer.subarray(4, 8).toString() !== 'ftyp') {
      throw new BadRequestException('Invalid MP4 video.');
    }
  }

  private getOwnedMediaKeys(
    slug: string,
    urls: Array<string | null>,
  ): string[] {
    const prefix = `${STORAGE_FOLDERS.EXERCISES}/${slug}/`;

    return urls
      .filter((url): url is string => Boolean(url))
      .map((url) => this.storage.getKeyFromUrl(url))
      .filter((key): key is string => key !== null && key.startsWith(prefix));
  }

  private async cleanup(keys: string[]): Promise<void> {
    const uniqueKeys = [...new Set(keys)];

    const results = await Promise.allSettled(
      uniqueKeys.map((key) => this.storage.delete(key)),
    );

    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        this.logger.warn(
          `Failed to clean up storage object: ${uniqueKeys[index]}`,
        );
      }
    });
  }
}
