export const AUTH_CONSTANTS = {
  ACCESS_TOKEN_TTL: 15 * 60,
  REFRESH_TOKEN_TTL: 7 * 24 * 60 * 60,
  REFRESH_COOKIE_NAME: 'refresh_token',
  REFRESH_COOKIE_PATH: '/api/v1/auth',
} as const;
