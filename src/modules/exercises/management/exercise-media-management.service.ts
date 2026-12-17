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
  STORAGE_LIMITS,
  STORAGE_CONTENT_TYPES,
  STORAGE_FOLDERS,
} from 'src/modules/storage/storage.constants';

import type { StorageVisibility } from 'src/modules/storage/storage.types';

import type { ExerciseManagementOptions } from '../types/exercise-management.types';

import { buildExerciseManagementAccess } from '../utils/build-exercise-management-access';

export enum EditableExerciseMediaType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
}

interface MediaStorageObject {
  key: string;
  visibility: StorageVisibility;
}

@Injectable()
export class ExerciseMediaManagementService {
  private readonly logger = new Logger(ExerciseMediaManagementService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  // Verify exercise management permissions.
  private async findExercise(
    options: ExerciseManagementOptions,
    exerciseId: string,
  ) {
    const exercise = await this.prisma.exercise.findFirst({
      where: {
        id: exerciseId,
        ...buildExerciseManagementAccess(options),
      },
      select: {
        id: true,
        slug: true,
        ownerId: true,
      },
    });

    if (!exercise) {
      throw new NotFoundException('Exercise not found.');
    }

    return exercise;
  }

  private getStorageConfig(exercise: {
    id: string;
    slug: string;
    ownerId: string | null;
  }): {
    prefix: string;
    visibility: StorageVisibility;
  } {
    if (exercise.ownerId) {
      return {
        prefix: `custom-exercises/${exercise.ownerId}/${exercise.id}/`,
        visibility: 'private',
      };
    }

    return {
      prefix: `${STORAGE_FOLDERS.EXERCISES}/${exercise.slug}/`,
      visibility: 'public',
    };
  }

  private validateFile(
    type: EditableExerciseMediaType,
    file: Express.Multer.File,
  ): void {
    if (!file?.buffer?.length) {
      throw new BadRequestException('File is required.');
    }

    if (type === EditableExerciseMediaType.IMAGE) {
      const allowedTypes: string[] = [
        STORAGE_CONTENT_TYPES.JPEG,
        STORAGE_CONTENT_TYPES.PNG,
        STORAGE_CONTENT_TYPES.WEBP,
      ];

      if (!allowedTypes.includes(file.mimetype)) {
        throw new BadRequestException(
          'Only JPEG, PNG and WebP images are supported.',
        );
      }

      if (file.buffer.length > STORAGE_LIMITS.IMAGE) {
        throw new BadRequestException('Image must not exceed 10 MB.');
      }

      return;
    }

    if (type !== EditableExerciseMediaType.VIDEO) {
      throw new BadRequestException('Unsupported media type.');
    }

    if (file.mimetype !== STORAGE_CONTENT_TYPES.MP4) {
      throw new BadRequestException('Only MP4 videos are supported.');
    }

    if (file.buffer.length > STORAGE_LIMITS.VIDEO) {
      throw new BadRequestException('Video must not exceed 50 MB.');
    }

    if (file.buffer.subarray(4, 8).toString() !== 'ftyp') {
      throw new BadRequestException('Invalid MP4 video.');
    }
  }

  private getMediaType(type: EditableExerciseMediaType) {
    return type === EditableExerciseMediaType.IMAGE
      ? ExerciseMediaType.IMAGE
      : ExerciseMediaType.VIDEO;
  }

  // Restrict storage cleanup to exercise-owned objects.
  private getOwnedKeys(
    prefix: string,
    urls: Array<string | null>,
  ): MediaStorageObject[] {
    return urls.flatMap((url) => {
      if (!url) return [];

      const key = this.storage.getKeyFromUrl(url);

      if (!key || !key.startsWith(prefix)) {
        return [];
      }

      return [
        {
          key,
          visibility: url.startsWith('private://')
            ? ('private' as const)
            : ('public' as const),
        },
      ];
    });
  }

  // Storage cleanup must not invalidate committed DB changes.
  private async cleanup(objects: MediaStorageObject[]): Promise<void> {
    const uniqueObjects = [
      ...new Map(
        objects.map((object) => [`${object.visibility}:${object.key}`, object]),
      ).values(),
    ];

    const results = await Promise.allSettled(
      uniqueObjects.map(({ key, visibility }) =>
        this.storage.delete(key, visibility),
      ),
    );

    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        this.logger.warn(
          `Failed to delete storage object: ${uniqueObjects[index].key}`,
        );
      }
    });
  }

  private handleTransactionError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2034'
    ) {
      throw new ConflictException(
        'Exercise was updated concurrently. Please retry.',
      );
    }

    throw error;
  }

  // Upload or replace exercise media.
  async upload(
    options: ExerciseManagementOptions,
    exerciseId: string,
    type: EditableExerciseMediaType,
    file: Express.Multer.File,
  ) {
    const exercise = await this.findExercise(options, exerciseId);

    this.validateFile(type, file);

    const { prefix, visibility } = this.getStorageConfig(exercise);

    const directory = `${prefix}${randomUUID()}`;
    const mediaType = this.getMediaType(type);

    const uploaded =
      type === EditableExerciseMediaType.IMAGE
        ? await this.storage.uploadImage({
            key: `${directory}/image.webp`,
            body: file.buffer,
            visibility,
          })
        : await this.storage.uploadVideo(
            `${directory}/video.mp4`,
            file.buffer,
            visibility,
          );

    const oldKeys: MediaStorageObject[] = [];

    const media = await (async () => {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            const current = await tx.exercise.findFirst({
              where: {
                id: exerciseId,
                ...buildExerciseManagementAccess(options),
              },
              select: { id: true },
            });

            if (!current) {
              throw new NotFoundException('Exercise not found.');
            }

            const where = {
              exerciseId,
              type: mediaType,
              language: null,
            };

            const existing = await tx.exerciseMedia.findMany({ where });

            oldKeys.push(
              ...this.getOwnedKeys(
                prefix,
                existing.flatMap((item) => [item.url, item.thumbnailUrl]),
              ),
            );

            // Preserve existing video thumbnails when replacing video.
            const thumbnailUrl =
              type === EditableExerciseMediaType.VIDEO
                ? (existing.find((item) => item.thumbnailUrl)?.thumbnailUrl ??
                  null)
                : null;

            await tx.exerciseMedia.deleteMany({ where });

            // Replace legacy video thumbnails with a standalone image.
            if (type === EditableExerciseMediaType.IMAGE) {
              const videos = await tx.exerciseMedia.findMany({
                where: {
                  exerciseId,
                  type: ExerciseMediaType.VIDEO,
                  language: null,
                },
                select: { thumbnailUrl: true },
              });

              oldKeys.push(
                ...this.getOwnedKeys(
                  prefix,
                  videos.map((video) => video.thumbnailUrl),
                ),
              );

              await tx.exerciseMedia.updateMany({
                where: {
                  exerciseId,
                  type: ExerciseMediaType.VIDEO,
                  language: null,
                },
                data: { thumbnailUrl: null },
              });
            }

            const created = await tx.exerciseMedia.create({
              data: {
                exerciseId,
                type: mediaType,
                url: uploaded.url,
                thumbnailUrl,
                language: null,
                sortOrder: type === EditableExerciseMediaType.IMAGE ? 0 : 1,
                isPrimary: true,
              },
            });

            // Never delete storage objects still referenced by media.
            const remaining = await tx.exerciseMedia.findMany({
              where: { exerciseId },
              select: {
                url: true,
                thumbnailUrl: true,
              },
            });

            const retainedKeys = new Set(
              this.getOwnedKeys(
                prefix,
                remaining.flatMap((item) => [item.url, item.thumbnailUrl]),
              ).map(({ key, visibility }) => `${visibility}:${key}`),
            );

            for (let index = oldKeys.length - 1; index >= 0; index--) {
              const object = oldKeys[index];

              if (retainedKeys.has(`${object.visibility}:${object.key}`)) {
                oldKeys.splice(index, 1);
              }
            }

            return created;
          },
          {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          },
        );
      } catch (error) {
        await this.cleanup([
          {
            key: uploaded.key,
            visibility,
          },
        ]);

        this.handleTransactionError(error);
      }
    })();

    // Delete replaced files only after a successful transaction.
    await this.cleanup(oldKeys);

    return {
      id: media.id,
      exerciseId,
      type: media.type,
    };
  }

  // Remove a selected media type.
  async remove(
    options: ExerciseManagementOptions,
    exerciseId: string,
    type: EditableExerciseMediaType,
  ) {
    const exercise = await this.findExercise(options, exerciseId);

    const { prefix } = this.getStorageConfig(exercise);
    const mediaType = this.getMediaType(type);

    const keys = await this.prisma.$transaction(
      async (tx) => {
        const current = await tx.exercise.findFirst({
          where: {
            id: exerciseId,
            ...buildExerciseManagementAccess(options),
          },
          select: { id: true },
        });

        if (!current) {
          throw new NotFoundException('Exercise not found.');
        }

        const where = {
          exerciseId,
          type: mediaType,
          language: null,
        };

        const media = await tx.exerciseMedia.findMany({
          where,
        });

        const urls = media.flatMap((item) => [item.url, item.thumbnailUrl]);

        await tx.exerciseMedia.deleteMany({ where });

        // Remove legacy thumbnails when deleting an image.
        if (type === EditableExerciseMediaType.IMAGE) {
          const videos = await tx.exerciseMedia.findMany({
            where: {
              exerciseId,
              type: ExerciseMediaType.VIDEO,
              language: null,
            },
            select: { thumbnailUrl: true },
          });

          urls.push(...videos.map((video) => video.thumbnailUrl));

          await tx.exerciseMedia.updateMany({
            where: {
              exerciseId,
              type: ExerciseMediaType.VIDEO,
              language: null,
            },
            data: {
              thumbnailUrl: null,
            },
          });
        }

        const remaining = await tx.exerciseMedia.findMany({
          where: { exerciseId },
          select: {
            url: true,
            thumbnailUrl: true,
          },
        });

        const retainedKeys = new Set(
          this.getOwnedKeys(
            prefix,
            remaining.flatMap((item) => [item.url, item.thumbnailUrl]),
          ).map(({ key, visibility }) => `${visibility}:${key}`),
        );

        return this.getOwnedKeys(prefix, urls).filter(
          ({ key, visibility }) => !retainedKeys.has(`${visibility}:${key}`),
        );
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );

    await this.cleanup(keys);

    return {
      exerciseId,
      type,
    };
  }

  // Soft-delete an exercise and remove associated media.
  async removeExercise(options: ExerciseManagementOptions, exerciseId: string) {
    const exercise = await this.findExercise(options, exerciseId);

    const { prefix } = this.getStorageConfig(exercise);

    const objects = await this.prisma.$transaction(
      async (tx) => {
        const deleted = await tx.exercise.update({
          where: {
            id: exerciseId,
            ...buildExerciseManagementAccess(options),
          },
          data: {
            isActive: false,
            deletedAt: new Date(),
          },
          select: {
            media: {
              select: {
                url: true,
                thumbnailUrl: true,
              },
            },
          },
        });

        await tx.favoriteExercise.deleteMany({
          where: { exerciseId },
        });

        await tx.exerciseMedia.deleteMany({
          where: { exerciseId },
        });

        return this.getOwnedKeys(
          prefix,
          deleted.media.flatMap((media) => [media.url, media.thumbnailUrl]),
        );
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );

    await this.cleanup(objects);

    return {
      id: exerciseId,
    };
  }
}
