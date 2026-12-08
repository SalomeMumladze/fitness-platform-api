import type { OAuthProvider } from '../../../generated/prisma/client';

export interface OAuthProfile {
  provider: OAuthProvider;
  providerAccountId: string;
  email: string | null;
  emailVerified: boolean;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
}

export interface OAuthRequestContext {
  userAgent?: string;
  ipAddress?: string;
}

export interface OAuthState {
  provider: OAuthProvider;
  state: string;
  codeVerifier: string;
  nonce: string;
  expiresAt: number;
}
