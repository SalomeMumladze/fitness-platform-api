import {
  ConflictException,
  Controller,
  Get,
  Logger,
  Query,
  Req,
  Res,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import type { Request, Response } from 'express';

import { OAuthProvider } from '../../../generated/prisma/enums';

import { Public } from '../../decorators/public.decorator';
import { SkipOnboarding } from '../../../modules/onboarding/decorators/skip-onboarding.decorator';

import { AuthCookieService } from '../../services/auth-cookie.service';

import { OAuthService } from '../services/oauth.service';
import { OAuthStateService } from '../services/oauth-state.service';
import { GoogleProvider } from '../providers/google.providers';

@ApiTags('Social Authentication')
@Public()
@SkipOnboarding()
@Controller('auth')
export class OAuthController {
  private readonly logger = new Logger(OAuthController.name);

  constructor(
    private readonly config: ConfigService,
    private readonly oauthService: OAuthService,
    private readonly oauthStateService: OAuthStateService,
    private readonly authCookieService: AuthCookieService,
    private readonly googleProvider: GoogleProvider,
  ) {}

  private getCallbackUrl(error?: string): string {
    const url = new URL(
      '/auth/callback',
      this.config.getOrThrow<string>('CLIENT_URL'),
    );

    if (error) {
      url.searchParams.set('error', error);
    }

    return url.toString();
  }

  @Get('google')
  @ApiOperation({ summary: 'Start Google authentication' })
  google(@Res() response: Response): void {
    const transaction = this.oauthStateService.create(
      OAuthProvider.GOOGLE,
      response,
    );

    response.redirect(
      this.googleProvider.getAuthorizationUrl(transaction),
    );
  }

  @Get('google/callback')
  @ApiOperation({ summary: 'Complete Google authentication' })
  async googleCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('error') error: string,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    try {
      const transaction = this.oauthStateService.consume(
        OAuthProvider.GOOGLE,
        state,
        request,
        response,
      );

      if (error || !code) {
        response.redirect(
          this.getCallbackUrl('authentication_cancelled'),
        );

        return;
      }

      const profile = await this.googleProvider.getProfile(
        code,
        transaction,
      );

      const result = await this.oauthService.authenticate(
        profile,
        {
          userAgent: request.get('user-agent'),
          ipAddress: request.ip,
        },
      );

      this.authCookieService.setRefreshCookie(
        response,
        result.refreshToken,
        result.expiresAt,
      );

      response.redirect(this.getCallbackUrl());
    } catch (error: unknown) {
      this.logger.warn('Google authentication failed');

      const errorCode =
        error instanceof ConflictException
          ? 'account_exists'
          : 'authentication_failed';

      response.redirect(this.getCallbackUrl(errorCode));
    }
  }
}