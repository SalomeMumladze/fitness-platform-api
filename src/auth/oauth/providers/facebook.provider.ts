import { Injectable, UnauthorizedException } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { createHmac } from 'node:crypto';

import { OAuthProvider } from '../../../generated/prisma/client';

import { OAUTH_CONSTANTS } from '../constants/oauth.constants';

import type { OAuthProfile, OAuthState } from '../types/oauth.types';

import type {
  FacebookTokenResponse,
  FacebookDebugTokenResponse,
  FacebookProfileResponse,
} from '../types/facebook.types';

@Injectable()
export class FacebookProvider {
  constructor(private readonly config: ConfigService) {}

  private get appId(): string {
    return this.config.getOrThrow<string>('FACEBOOK_APP_ID');
  }

  private get appSecret(): string {
    return this.config.getOrThrow<string>('FACEBOOK_APP_SECRET');
  }

  private get callbackUrl(): string {
    return this.config.getOrThrow<string>('FACEBOOK_CALLBACK_URL');
  }

  private get version(): string {
    return this.config.getOrThrow<string>('FACEBOOK_GRAPH_API_VERSION');
  }

  private get graphUrl(): string {
    return `${OAUTH_CONSTANTS.FACEBOOK.GRAPH_URL}/${this.version}`;
  }

  // Generates the Facebook authorization URL.
  getAuthorizationUrl(transaction: OAuthState): string {
    const url = new URL(
      `${OAUTH_CONSTANTS.FACEBOOK.AUTH_URL}/${this.version}/dialog/oauth`,
    );

    url.search = new URLSearchParams({
      client_id: this.appId,
      redirect_uri: this.callbackUrl,
      response_type: 'code',
      state: transaction.state,
      scope: OAUTH_CONSTANTS.FACEBOOK.SCOPES.join(','),
    }).toString();

    return url.toString();
  }

  // Executes a Facebook Graph API request.
  private async request<T>(url: URL, options?: RequestInit): Promise<T> {
    const response = await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      throw new UnauthorizedException(OAUTH_CONSTANTS.ERRORS.INVALID_PROFILE);
    }

    return (await response.json()) as T;
  }

  // Exchanges the authorization code for an access token.
  private async exchangeCode(code: string): Promise<string> {
    const url = new URL(`${this.graphUrl}/oauth/access_token`);

    const result = await this.request<FacebookTokenResponse>(url, {
      method: 'POST',
      body: new URLSearchParams({
        client_id: this.appId,
        client_secret: this.appSecret,
        redirect_uri: this.callbackUrl,
        code,
      }),
    });

    if (!result.access_token) {
      throw new UnauthorizedException(OAUTH_CONSTANTS.ERRORS.INVALID_PROFILE);
    }

    return result.access_token;
  }

  // Verifies that the token belongs to this application.
  private async verifyToken(accessToken: string): Promise<string> {
    const url = new URL(`${this.graphUrl}/debug_token`);

    url.searchParams.set('input_token', accessToken);

    const { data } = await this.request<FacebookDebugTokenResponse>(url, {
      headers: {
        Authorization: `Bearer ${this.appId}|${this.appSecret}`,
      },
    });

    if (
      !data?.is_valid ||
      data.app_id !== this.appId ||
      !data.user_id ||
      (data.expires_at && data.expires_at * 1000 <= Date.now())
    ) {
      throw new UnauthorizedException(OAUTH_CONSTANTS.ERRORS.INVALID_PROFILE);
    }

    return data.user_id;
  }

  // Generates proof that the request originates from our server.
  private createAppSecretProof(accessToken: string): string {
    return createHmac('sha256', this.appSecret)
      .update(accessToken)
      .digest('hex');
  }

  // Retrieves and validates the Facebook user profile.
  async getProfile(code: string): Promise<OAuthProfile> {
    try {
      const accessToken = await this.exchangeCode(code);
      const userId = await this.verifyToken(accessToken);

      const url = new URL(`${this.graphUrl}/me`);

      url.search = new URLSearchParams({
        fields: 'id,email,first_name,last_name,picture.type(large)',
        appsecret_proof: this.createAppSecretProof(accessToken),
      }).toString();

      const profile = await this.request<FacebookProfileResponse>(url, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!profile.id || profile.id !== userId) {
        throw new UnauthorizedException(OAUTH_CONSTANTS.ERRORS.INVALID_PROFILE);
      }

      return {
        provider: OAuthProvider.FACEBOOK,
        providerAccountId: profile.id,
        email: profile.email ?? null,
        emailVerified: false,
        firstName: profile.first_name ?? null,
        lastName: profile.last_name ?? null,
        avatarUrl: profile.picture?.data?.is_silhouette
          ? null
          : (profile.picture?.data?.url ?? null),
      };
    } catch {
      throw new UnauthorizedException(OAUTH_CONSTANTS.ERRORS.INVALID_PROFILE);
    }
  }
}
