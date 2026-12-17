export type StorageVisibility = 'public' | 'private';

export interface StorageConfig {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicUrl: string;

  privateBucketName: string;
  privateAccessKeyId: string;
  privateSecretAccessKey: string;
}

export interface UploadFileOptions {
  key: string;
  body: Buffer;
  contentType: string;
  cacheControl?: string;
  visibility?: StorageVisibility;
}

export interface UploadedFile {
  key: string;
  url: string;
  size: number;
  contentType: string;
}

export interface UploadImageOptions {
  key: string;
  body: Buffer;
  width?: number;
  height?: number;
  quality?: number;
  visibility?: StorageVisibility;
}