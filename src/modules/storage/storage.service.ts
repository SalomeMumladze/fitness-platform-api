import {
  Injectable,
  Inject,
  Logger,
  BadRequestException,
  ServiceUnavailableException,
  OnModuleDestroy,
} from '@nestjs/common';

import type { ConfigType } from '@nestjs/config';

import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';

import sharp from 'sharp';

import { storageConfig } from './storage.config';

import {
  STORAGE_CACHE_CONTROL,
  STORAGE_CONTENT_TYPES,
  STORAGE_IMAGE_CONFIG,
  STORAGE_LIMITS,
} from './storage.constants';

import type {
  UploadFileOptions,
  UploadImageOptions,
  UploadedFile,
} from './storage.types';

@Injectable()
export class StorageService implements OnModuleDestroy {
  private readonly logger = new Logger(StorageService.name);

  private readonly client: S3Client;

  constructor(
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
  ) {
    this.client = new S3Client({
      region: 'auto',

      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,

      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },

      maxAttempts: 3,
    });
  }

  onModuleDestroy(): void {
    this.client.destroy();
  }

  getPublicUrl(key: string): string {
    this.validateKey(key);

    const encodedKey = key.split('/').map(encodeURIComponent).join('/');

    return `${this.config.publicUrl}/${encodedKey}`;
  }

  async upload(options: UploadFileOptions): Promise<UploadedFile> {
    const {
      key,
      body,
      contentType,
      cacheControl = STORAGE_CACHE_CONTROL,
    } = options;

    this.validateKey(key);

    if (!body.length) {
      throw new BadRequestException('File is empty.');
    }

    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.config.bucketName,
          Key: key,
          Body: body,
          ContentType: contentType,
          ContentLength: body.length,
          CacheControl: cacheControl,
        }),
      );

      return {
        key,
        url: this.getPublicUrl(key),
        size: body.length,
        contentType,
      };
    } catch (error) {
      this.logError(`Failed to upload: ${key}`, error);

      throw new ServiceUnavailableException('Failed to upload file.');
    }
  }

  async uploadImage(options: UploadImageOptions): Promise<UploadedFile> {
    const {
      key,
      body,
      width = STORAGE_IMAGE_CONFIG.WIDTH,
      height = STORAGE_IMAGE_CONFIG.HEIGHT,
      quality = STORAGE_IMAGE_CONFIG.QUALITY,
    } = options;

    this.validateKey(key);

    if (!body.length || body.length > STORAGE_LIMITS.IMAGE) {
      throw new BadRequestException('Invalid image size.');
    }

    const imageKey = key.replace(/\.[^/.]+$/, '') + '.webp';

    let optimized: Buffer;

    try {
      const image = sharp(body, {
        limitInputPixels: STORAGE_IMAGE_CONFIG.MAX_INPUT_PIXELS,
      });

      const metadata = await image.metadata();

      if (
        !metadata.format ||
        !['jpeg', 'png', 'webp'].includes(metadata.format)
      ) {
        throw new Error('Unsupported image format.');
      }

      optimized = await image
        .rotate()
        .resize({
          width,
          height,
          fit: 'contain',
          background: '#ffffff',
        })
        .webp({ quality })
        .toBuffer();
    } catch {
      throw new BadRequestException('Invalid or unsupported image.');
    }

    return this.upload({
      key: imageKey,
      body: optimized,
      contentType: STORAGE_CONTENT_TYPES.WEBP,
    });
  }

  async uploadVideo(key: string, body: Buffer): Promise<UploadedFile> {
    this.validateKey(key);

    if (!body.length || body.length > STORAGE_LIMITS.VIDEO) {
      throw new BadRequestException('Invalid video size.');
    }

    if (
      !key.toLowerCase().endsWith('.mp4') ||
      body.subarray(4, 8).toString() !== 'ftyp'
    ) {
      throw new BadRequestException('Only MP4 videos are supported.');
    }

    return this.upload({
      key,
      body,
      contentType: STORAGE_CONTENT_TYPES.MP4,
    });
  }

  async exists(key: string): Promise<boolean> {
    this.validateKey(key);

    try {
      await this.client.send(
        new HeadObjectCommand({
          Bucket: this.config.bucketName,
          Key: key,
        }),
      );

      return true;
    } catch (error) {
      const status = (
        error as {
          $metadata?: {
            httpStatusCode?: number;
          };
        }
      ).$metadata?.httpStatusCode;

      if (status === 404) {
        return false;
      }

      this.logError(`Failed to check file: ${key}`, error);

      throw new ServiceUnavailableException('Failed to check file.');
    }
  }

  getKeyFromUrl(url: string): string | null {
    try {
      const base = new URL(`${this.config.publicUrl}/`);
      const target = new URL(url);

      if (
        target.origin !== base.origin ||
        !target.pathname.startsWith(base.pathname)
      ) {
        return null;
      }

      const key = target.pathname
        .slice(base.pathname.length)
        .split('/')
        .map(decodeURIComponent)
        .join('/');

      this.validateKey(key);

      return key;
    } catch {
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    this.validateKey(key);

    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.config.bucketName,
          Key: key,
        }),
      );
    } catch (error) {
      this.logError(`Failed to delete: ${key}`, error);

      throw new ServiceUnavailableException('Failed to delete file.');
    }
  }

  private validateKey(key: string): void {
    const segments = key.split('/');

    if (
      !key ||
      key.includes('\\') ||
      segments.some(
        (segment) => !segment || segment === '.' || segment === '..',
      ) ||
      Buffer.byteLength(key, 'utf8') > 1024
    ) {
      throw new BadRequestException('Invalid storage key.');
    }
  }

  private logError(message: string, error: unknown): void {
    this.logger.error(
      message,
      error instanceof Error ? error.stack : undefined,
    );
  }
}
