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
  GetObjectCommand,
} from '@aws-sdk/client-s3';

import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import sharp from 'sharp';

import { storageConfig } from './storage.config';

import {
  STORAGE_CACHE_CONTROL,
  STORAGE_PRIVATE_CACHE_CONTROL,
  STORAGE_SIGNED_URL_EXPIRATION,
  STORAGE_CONTENT_TYPES,
  STORAGE_IMAGE_CONFIG,
  STORAGE_LIMITS,
} from './storage.constants';

import type {
  UploadFileOptions,
  UploadImageOptions,
  UploadedFile,
  StorageVisibility,
} from './storage.types';

@Injectable()
export class StorageService implements OnModuleDestroy {
  private readonly logger = new Logger(StorageService.name);

  private readonly client: S3Client;
  private readonly privateClient: S3Client;

  constructor(
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
  ) {
    this.client = this.createClient(
      config.accessKeyId,
      config.secretAccessKey,
    );

    this.privateClient = this.createClient(
      config.privateAccessKeyId,
      config.privateSecretAccessKey,
    );
  }

  // Create an isolated R2 client.
  private createClient(
    accessKeyId: string,
    secretAccessKey: string,
  ): S3Client {
    return new S3Client({
      region: 'auto',

      endpoint:
        `https://${this.config.accountId}.r2.cloudflarestorage.com`,

      credentials: {
        accessKeyId,
        secretAccessKey,
      },

      maxAttempts: 3,
    });
  }

  // Resolve the storage client and bucket.
  private getStorage(visibility: StorageVisibility) {
    return visibility === 'private'
      ? {
          client: this.privateClient,
          bucket: this.config.privateBucketName,
        }
      : {
          client: this.client,
          bucket: this.config.bucketName,
        };
  }

  onModuleDestroy(): void {
    this.client.destroy();
    this.privateClient.destroy();
  }

  // Generate a permanent public URL.
  getPublicUrl(key: string): string {
    this.validateKey(key);

    const encodedKey = key
      .split('/')
      .map(encodeURIComponent)
      .join('/');

    return `${this.config.publicUrl}/${encodedKey}`;
  }

  // Generate temporary access to a private object.
  async getPrivateUrl(key: string): Promise<string> {
    this.validateKey(key);

    try {
      return await getSignedUrl(
        this.privateClient,
        new GetObjectCommand({
          Bucket: this.config.privateBucketName,
          Key: key,
        }),
        {
          expiresIn: STORAGE_SIGNED_URL_EXPIRATION,
        },
      );
    } catch (error) {
      this.logError('Failed to sign private object.', error);

      throw new ServiceUnavailableException(
        'Failed to generate media URL.',
      );
    }
  }

  // Upload an object to the selected bucket.
  async upload(options: UploadFileOptions): Promise<UploadedFile> {
    const {
      key,
      body,
      contentType,
      visibility = 'public',
      cacheControl,
    } = options;

    this.validateKey(key);

    if (!body.length) {
      throw new BadRequestException('File is empty.');
    }

    const { client, bucket } = this.getStorage(visibility);

    try {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
          ContentLength: body.length,

          CacheControl:
            visibility === 'private'
              ? STORAGE_PRIVATE_CACHE_CONTROL
              : cacheControl ?? STORAGE_CACHE_CONTROL,
        }),
      );

      return {
        key,

        // Persist a storage reference, not an expiring signed URL.
        url:
          visibility === 'private'
            ? `private://${key}`
            : this.getPublicUrl(key),

        size: body.length,
        contentType,
      };
    } catch (error) {
      this.logError(`Failed to upload: ${key}`, error);

      throw new ServiceUnavailableException(
        'Failed to upload file.',
      );
    }
  }

  // Optimize images before uploading.
  async uploadImage(
    options: UploadImageOptions,
  ): Promise<UploadedFile> {
    const {
      key,
      body,
      width = STORAGE_IMAGE_CONFIG.WIDTH,
      height = STORAGE_IMAGE_CONFIG.HEIGHT,
      quality = STORAGE_IMAGE_CONFIG.QUALITY,
      visibility = 'public',
    } = options;

    this.validateKey(key);

    if (!body.length || body.length > STORAGE_LIMITS.IMAGE) {
      throw new BadRequestException('Invalid image size.');
    }

    const imageKey = key.replace(/\.[^/.]+$/, '') + '.webp';

    let optimized: Buffer;

    try {
      const image = sharp(body, {
        limitInputPixels:
          STORAGE_IMAGE_CONFIG.MAX_INPUT_PIXELS,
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
      throw new BadRequestException(
        'Invalid or unsupported image.',
      );
    }

    return this.upload({
      key: imageKey,
      body: optimized,
      contentType: STORAGE_CONTENT_TYPES.WEBP,
      visibility,
    });
  }

  // Validate and upload MP4 videos.
  async uploadVideo(
    key: string,
    body: Buffer,
    visibility: StorageVisibility = 'public',
  ): Promise<UploadedFile> {
    this.validateKey(key);

    if (!body.length || body.length > STORAGE_LIMITS.VIDEO) {
      throw new BadRequestException('Invalid video size.');
    }

    if (
      !key.toLowerCase().endsWith('.mp4') ||
      body.subarray(4, 8).toString() !== 'ftyp'
    ) {
      throw new BadRequestException(
        'Only MP4 videos are supported.',
      );
    }

    return this.upload({
      key,
      body,
      contentType: STORAGE_CONTENT_TYPES.MP4,
      visibility,
    });
  }

  // Check whether an object exists.
  async exists(
    key: string,
    visibility: StorageVisibility = 'public',
  ): Promise<boolean> {
    this.validateKey(key);

    const { client, bucket } = this.getStorage(visibility);

    try {
      await client.send(
        new HeadObjectCommand({
          Bucket: bucket,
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

      throw new ServiceUnavailableException(
        'Failed to check file.',
      );
    }
  }

  // Extract a key from a public URL or private reference.
  getKeyFromUrl(url: string): string | null {
    try {
      if (url.startsWith('private://')) {
        const key = url.slice('private://'.length);

        this.validateKey(key);

        return key;
      }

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

  // Delete an object from the selected bucket.
  async delete(
    key: string,
    visibility: StorageVisibility = 'public',
  ): Promise<void> {
    this.validateKey(key);

    const { client, bucket } = this.getStorage(visibility);

    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
      );
    } catch (error) {
      this.logError(`Failed to delete: ${key}`, error);

      throw new ServiceUnavailableException(
        'Failed to delete file.',
      );
    }
  }

  // Prevent invalid storage paths.
  private validateKey(key: string): void {
    const segments = key.split('/');

    if (
      !key ||
      key.includes('\\') ||
      segments.some(
        (segment) =>
          !segment || segment === '.' || segment === '..',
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