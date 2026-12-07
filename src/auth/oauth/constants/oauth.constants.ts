export const OAUTH_CONSTANTS = {
  STATE_COOKIE_NAME: 'oauth_state',
  STATE_COOKIE_PATH: '/api/v1/auth',
  STATE_TTL: 10 * 60 * 1000,

  GOOGLE: {
    SCOPES: ['openid', 'email', 'profile'],
  },

  ERRORS: {
    INVALID_STATE: 'Invalid or expired authentication state.',
    INVALID_PROFILE: 'Unable to verify your social account.',
    EMAIL_REQUIRED: 'An email address is required.',
    EMAIL_NOT_VERIFIED: 'Your email address is not verified.',
    ACCOUNT_INACTIVE: 'Your account is inactive.',
    ACCOUNT_EXISTS: 'Please sign in to link your social account.',
    AUTHENTICATION_FAILED: 'Social authentication failed.',
  },
} as const;
