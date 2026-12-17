import {
  Injectable,
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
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
} from 'src/modules/storage/storage.constants';
import type { StorageVisibility } from 'src/modules/storage/storage.types';

export enum CustomExerciseMediaType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
}
interface MediaStorageObject {
  key: string;
  visibility: StorageVisibility;
}

@Injectable()
export class CustomExerciseMediaService {
  private readonly logger = new Logger(CustomExerciseMediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  // Verify exercise ownership.
  private async findOwnedExercise(userId: string, exerciseId: string) {
    if (!userId) {
      throw new UnauthorizedException();
    }

    const exercise = await this.prisma.exercise.findFirst({
      where: {
        id: exerciseId,
        ownerId: userId,
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    if (!exercise) {
      throw new NotFoundException('Exercise not found.');
    }

    return exercise;
  }

  private getPrefix(userId: string, exerciseId: string) {
    return `custom-exercises/${userId}/${exerciseId}/`;
  }

  // Validate uploaded file.
  private validateFile(
    type: CustomExerciseMediaType,
    file: Express.Multer.File,
  ): void {
    if (!file?.buffer?.length) {
      throw new BadRequestException('File is required.');
    }

    if (type === CustomExerciseMediaType.IMAGE) {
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

    if (file.mimetype !== STORAGE_CONTENT_TYPES.MP4) {
      throw new BadRequestException('Only MP4 videos are supported.');
    }

    if (file.buffer.length > STORAGE_LIMITS.VIDEO) {
      throw new BadRequestException('Video must not exceed 50 MB.');
    }
  }

  // Remove storage objects without affecting committed DB changes.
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
  private getMediaType(type: CustomExerciseMediaType) {
    return type === CustomExerciseMediaType.IMAGE
      ? ExerciseMediaType.IMAGE
      : ExerciseMediaType.VIDEO;
  }

  // Upload or replace exercise media.
  async upload(
    userId: string,
    exerciseId: string,
    type: CustomExerciseMediaType,
    file: Express.Multer.File,
  ) {
    await this.findOwnedExercise(userId, exerciseId);

    this.validateFile(type, file);

    const prefix = this.getPrefix(userId, exerciseId);
    const directory = `${prefix}${randomUUID()}`;

    const mediaType = this.getMediaType(type);

    const uploaded =
      type === CustomExerciseMediaType.IMAGE
        ? await this.storage.uploadImage({
            key: `${directory}/image.webp`,
            body: file.buffer,
            visibility: 'private',
          })
        : await this.storage.uploadVideo(
            `${directory}/video.mp4`,
            file.buffer,
            'private',
          );

    const oldKeys: MediaStorageObject[] = [];

    try {
      const media = await this.prisma.$transaction(
        async (tx) => {
          const exercise = await tx.exercise.findFirst({
            where: {
              id: exerciseId,
              ownerId: userId,
              isActive: true,
            },
            select: { id: true },
          });

          if (!exercise) {
            throw new NotFoundException('Exercise not found.');
          }

          const existing = await tx.exerciseMedia.findMany({
            where: {
              exerciseId,
              type: mediaType,
              language: null,
            },
          });

          oldKeys.push(
            ...this.getOwnedKeys(
              prefix,
              existing.flatMap((item) => [item.url, item.thumbnailUrl]),
            ),
          );

          await tx.exerciseMedia.deleteMany({
            where: {
              exerciseId,
              type: mediaType,
              language: null,
            },
          });

          return tx.exerciseMedia.create({
            data: {
              exerciseId,
              type: mediaType,
              url: uploaded.url,
              thumbnailUrl: null,
              language: null,
              sortOrder: type === CustomExerciseMediaType.IMAGE ? 0 : 1,
              isPrimary: true,
            },
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );

      await this.cleanup([
        {
          key: uploaded.key,
          visibility: 'private',
        },
      ]);

      return media;
    } catch (error) {
      await this.cleanup([
        {
          key: uploaded.key,
          visibility: 'private',
        },
      ]);

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ConflictException(
          'Media was updated concurrently. Please retry.',
        );
      }

      throw error;
    }
  }

  // Delete media owned by the current user.
  async remove(
    userId: string,
    exerciseId: string,
    type: CustomExerciseMediaType,
  ) {
    await this.findOwnedExercise(userId, exerciseId);

    const prefix = this.getPrefix(userId, exerciseId);
    const mediaType = this.getMediaType(type);

    const keys = await this.prisma.$transaction(
      async (tx) => {
        const exercise = await tx.exercise.findFirst({
          where: {
            id: exerciseId,
            ownerId: userId,
            isActive: true,
          },
          select: { id: true },
        });

        if (!exercise) {
          throw new NotFoundException('Exercise not found.');
        }

        const media = await tx.exerciseMedia.findMany({
          where: {
            exerciseId,
            type: mediaType,
            language: null,
          },
        });

        await tx.exerciseMedia.deleteMany({
          where: {
            exerciseId,
            type: mediaType,
            language: null,
          },
        });

        return this.getOwnedKeys(
          prefix,
          media.flatMap((item) => [item.url, item.thumbnailUrl]),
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

  // Soft-delete an exercise and clean up its media.
  async removeExercise(userId: string, exerciseId: string) {
    await this.findOwnedExercise(userId, exerciseId);

    const prefix = this.getPrefix(userId, exerciseId);

    const objects = await this.prisma.$transaction(
      async (tx) => {
        const exercise = await tx.exercise.update({
          where: {
            id: exerciseId,
            ownerId: userId,
            isActive: true,
          },
          data: {
            isActive: false,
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
          where: {
            exerciseId,
            userId,
          },
        });

        await tx.exerciseMedia.deleteMany({
          where: {
            exerciseId,
          },
        });

        return this.getOwnedKeys(
          prefix,
          exercise.media.flatMap((media) => [media.url, media.thumbnailUrl]),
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
