import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { CookieOptions, Response } from 'express';

import { AUTH_CONSTANTS } from '../constants/auth.constants';

@Injectable()
export class AuthCookieService {
  constructor(private readonly config: ConfigService) {}

  private getOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: AUTH_CONSTANTS.REFRESH_COOKIE_PATH,
    };
  }

  // Stores the refresh token in an HttpOnly cookie.
  setRefreshCookie(response: Response, token: string, expiresAt: Date): void {
    response.cookie(AUTH_CONSTANTS.REFRESH_COOKIE_NAME, token, {
      ...this.getOptions(),
      expires: expiresAt,
    });
  }

  // Removes the current refresh token cookie.
  clearRefreshCookie(response: Response): void {
    response.clearCookie(AUTH_CONSTANTS.REFRESH_COOKIE_NAME, this.getOptions());
  }
}
