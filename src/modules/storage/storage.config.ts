import { registerAs } from '@nestjs/config';

import type { StorageConfig } from './storage.types';

const getRequiredEnv = (key: string): string => {
  const value = process.env[key]?.trim();

  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }

  return value;
};

export const storageConfig = registerAs('storage', (): StorageConfig => ({
  accountId: getRequiredEnv('R2_ACCOUNT_ID'),
  accessKeyId: getRequiredEnv('R2_ACCESS_KEY_ID'),
  secretAccessKey: getRequiredEnv('R2_SECRET_ACCESS_KEY'),
  bucketName: getRequiredEnv('R2_BUCKET_NAME'),
  publicUrl: getRequiredEnv('R2_PUBLIC_URL').replace(/\/+$/, ''),
  privateBucketName: getRequiredEnv('R2_PRIVATE_BUCKET_NAME'),
  privateAccessKeyId: getRequiredEnv('R2_PRIVATE_ACCESS_KEY_ID'),
  privateSecretAccessKey: getRequiredEnv('R2_PRIVATE_SECRET_ACCESS_KEY'),
}));
