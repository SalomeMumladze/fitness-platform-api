import { Injectable, UnauthorizedException } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import { OAuth2Client, CodeChallengeMethod } from 'google-auth-library';

import { createHash } from 'node:crypto';

import { OAuthProvider } from '../../../generated/prisma/client';

import { OAUTH_CONSTANTS } from '../constants/oauth.constants';

import type { OAuthProfile, OAuthState } from '../types/oauth.types';

@Injectable()
export class GoogleProvider {
  constructor(private readonly config: ConfigService) {}

  private getClient(): OAuth2Client {
    return new OAuth2Client({
      clientId: this.config.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      clientSecret: this.config.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
      redirectUri: this.config.getOrThrow<string>('GOOGLE_CALLBACK_URL'),
    });
  }

  // Generates the Google authorization URL with PKCE.
  getAuthorizationUrl(transaction: OAuthState): string {
    const client = this.getClient();

    const codeChallenge = createHash('sha256')
      .update(transaction.codeVerifier)
      .digest('base64url');

    const authorizationUrl = client.generateAuthUrl({
      scope: [...OAUTH_CONSTANTS.GOOGLE.SCOPES],
      access_type: 'online',
      prompt: 'select_account',
      state: transaction.state,
      code_challenge: codeChallenge,
      code_challenge_method: CodeChallengeMethod.S256,
    });

    const url = new URL(authorizationUrl);

    url.searchParams.set('nonce', transaction.nonce);

    return url.toString();
  }

  // Exchanges the authorization code and verifies identity.
  async getProfile(
    code: string,
    transaction: OAuthState,
  ): Promise<OAuthProfile> {
    try {
      const client = this.getClient();

      const { tokens } = await client.getToken({
        code,
        codeVerifier: transaction.codeVerifier,
      });

      if (!tokens.id_token) {
        throw new Error('Missing Google ID token');
      }

      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: this.config.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      });

      const payload = ticket.getPayload();

      if (!payload?.sub || payload.nonce !== transaction.nonce) {
        throw new Error('Invalid Google identity');
      }

      return {
        provider: OAuthProvider.GOOGLE,
        providerAccountId: payload.sub,
        email: payload.email ?? null,
        emailVerified: payload.email_verified === true,
        firstName: payload.given_name ?? null,
        lastName: payload.family_name ?? null,
        avatarUrl: payload.picture ?? null,
      };
    } catch {
      throw new UnauthorizedException(OAUTH_CONSTANTS.ERRORS.INVALID_PROFILE);
    }
  }
}
