export const TRANSLATION_CONFIG = {
  GOOGLE_API_URL: 'https://translation.googleapis.com/language/translate/v2',

  PROVIDER: 'google',

  BATCH_SIZE: 50,

  MAX_RETRIES: 3,

  REQUEST_TIMEOUT: 30_000,

  RETRY_DELAY: 1_000,
} as const;

export const TRANSLATION_LANGUAGE_MAP = {
  EN: 'en',
  KA: 'ka',
} as const;
