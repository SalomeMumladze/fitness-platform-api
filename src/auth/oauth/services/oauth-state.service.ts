import { Injectable, UnauthorizedException } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import type { CookieOptions, Request, Response } from 'express';

import type { OAuthProvider } from '../../../generated/prisma/client';

import { OAUTH_CONSTANTS } from '../constants/oauth.constants';
import type { OAuthState } from '../types/oauth.types';

@Injectable()
export class OAuthStateService {
  constructor(private readonly config: ConfigService) {}

  private getCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: OAUTH_CONSTANTS.STATE_COOKIE_PATH,
    };
  }

  private sign(value: string): string {
    return createHmac(
      'sha256',
      this.config.getOrThrow<string>('OAUTH_STATE_SECRET'),
    )
      .update(value)
      .digest('base64url');
  }

  private equals(first: string, second: string): boolean {
    const a = Buffer.from(first);
    const b = Buffer.from(second);

    return a.length === b.length && timingSafeEqual(a, b);
  }

  // Creates a signed OAuth transaction cookie.
  create(provider: OAuthProvider, response: Response): OAuthState {
    const payload: OAuthState = {
      provider,
      state: randomBytes(32).toString('base64url'),
      codeVerifier: randomBytes(32).toString('base64url'),
      nonce: randomBytes(32).toString('base64url'),
      expiresAt: Date.now() + OAUTH_CONSTANTS.STATE_TTL,
    };

    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');

    response.cookie(
      OAUTH_CONSTANTS.STATE_COOKIE_NAME,
      `${encoded}.${this.sign(encoded)}`,
      {
        ...this.getCookieOptions(),
        maxAge: OAUTH_CONSTANTS.STATE_TTL,
      },
    );

    return payload;
  }

  // Validates and clears the OAuth transaction cookie.
  consume(
    provider: OAuthProvider,
    state: string,
    request: Request,
    response: Response,
  ): OAuthState {
    const cookie: unknown =
      request.cookies?.[OAUTH_CONSTANTS.STATE_COOKIE_NAME];

    response.clearCookie(
      OAUTH_CONSTANTS.STATE_COOKIE_NAME,
      this.getCookieOptions(),
    );

    try {
      if (typeof cookie !== 'string' || !state) {
        throw new Error('Missing OAuth state');
      }

      const parts = cookie.split('.');

      if (parts.length !== 2) {
        throw new Error('Invalid OAuth cookie');
      }

      const [encoded, signature] = parts;

      if (!this.equals(signature, this.sign(encoded))) {
        throw new Error('Invalid OAuth signature');
      }

      const payload = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8'),
      ) as OAuthState;

      if (
        payload.provider !== provider ||
        !Number.isFinite(payload.expiresAt) ||
        payload.expiresAt <= Date.now() ||
        typeof payload.state !== 'string' ||
        typeof payload.codeVerifier !== 'string' ||
        typeof payload.nonce !== 'string' ||
        !this.equals(payload.state, state)
      ) {
        throw new Error('Invalid OAuth state');
      }

      return payload;
    } catch {
      throw new UnauthorizedException(OAUTH_CONSTANTS.ERRORS.INVALID_STATE);
    }
  }
}
