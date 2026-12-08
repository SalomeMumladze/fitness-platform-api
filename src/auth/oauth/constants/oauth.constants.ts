export const OAUTH_CONSTANTS = {
  STATE_COOKIE_NAME: 'oauth_state',
  STATE_COOKIE_PATH: '/api/v1/auth',
  STATE_TTL: 10 * 60 * 1000,

  GOOGLE: {
    SCOPES: ['openid', 'email', 'profile'],
  },

  FACEBOOK: {
    SCOPES: ['email', 'public_profile'],
    AUTH_URL: 'https://www.facebook.com',
    GRAPH_URL: 'https://graph.facebook.com',
  },

  ERRORS: {
    INVALID_STATE: 'Invalid or expired authentication state.',
    INVALID_PROFILE: 'Unable to verify your social account.',
    EMAIL_REQUIRED: 'An email address is required.',
    EMAIL_NOT_VERIFIED: 'Your email address is not verified.',
    ACCOUNT_INACTIVE: 'Your account is inactive.',
    ACCOUNT_EXISTS: 'Please sign in to link your social account.',
    AUTHENTICATION_FAILED: 'Social authentication failed.',
    INVALID_VERIFICATION_TOKEN: 'Invalid or expired email verification token.',
    VERIFICATION_EMAIL_FAILED: 'Unable to send verification email.',
  },

  EMAIL_VERIFICATION: {
    TOKEN_BYTES: 32,
    TOKEN_TTL: 15 * 60 * 1000,
    RESEND_COOLDOWN: 60 * 1000,
  },
} as const;
