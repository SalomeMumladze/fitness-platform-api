export const STORAGE_FOLDERS = {
  EXERCISES: 'exercises',
  CUSTOM_EXERCISES: 'custom-exercises',
  FOODS: 'foods',
  CATEGORIES: 'categories',
} as const;

export const STORAGE_CONTENT_TYPES = {
  WEBP: 'image/webp',
  JPEG: 'image/jpeg',
  PNG: 'image/png',
  MP4: 'video/mp4',
} as const;

export const STORAGE_IMAGE_CONFIG = {
  WIDTH: 800,
  HEIGHT: 800,
  QUALITY: 85,
  MAX_INPUT_PIXELS: 40_000_000,
} as const;

export const STORAGE_CACHE_CONTROL = 'public, max-age=86400';

export const STORAGE_PRIVATE_CACHE_CONTROL = 'private, no-store';

export const STORAGE_SIGNED_URL_EXPIRATION = 15 * 60;

export const STORAGE_LIMITS = {
  IMAGE: 10 * 1024 * 1024,
  VIDEO: 50 * 1024 * 1024,
} as const;
