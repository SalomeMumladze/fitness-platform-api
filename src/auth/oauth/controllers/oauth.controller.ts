import {
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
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
import { OAuthVerificationService } from '../services/oauth-verification.service';

import { GoogleProvider } from '../providers/google.providers';
import { FacebookProvider } from '../providers/facebook.provider';

import { VerifyOAuthEmailDto } from '../dto/verify-oauth-email.dto';

import { OAUTH_CONSTANTS } from '../constants/oauth.constants';

import type { OAuthProfile, OAuthState } from '../types/oauth.types';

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
    private readonly facebookProvider: FacebookProvider,
    private readonly verificationService: OAuthVerificationService,
  ) {}

  // Generates a trusted frontend redirect URL.
  private getClientUrl(path: string, error?: string): string {
    const url = new URL(path, this.config.getOrThrow<string>('CLIENT_URL'));

    if (error) {
      url.searchParams.set('error', error);
    }

    return url.toString();
  }

  // Starts an OAuth authentication transaction.
  private startAuthentication(
    provider: OAuthProvider,
    response: Response,
    authorize: (transaction: OAuthState) => string,
  ): void {
    const transaction = this.oauthStateService.create(provider, response);

    response.redirect(authorize(transaction));
  }

  // Maps authentication exceptions to public error codes.
  private resolveError(error: unknown): string {
    if (error instanceof ConflictException) {
      return 'account_exists';
    }

    if (error instanceof UnauthorizedException) {
      switch (error.message) {
        case OAUTH_CONSTANTS.ERRORS.EMAIL_NOT_VERIFIED:
          return 'email_verification_required';

        case OAUTH_CONSTANTS.ERRORS.EMAIL_REQUIRED:
          return 'email_required';

        default:
          return 'authentication_failed';
      }
    }

    return 'authentication_failed';
  }

  // Completes authentication for any supported OAuth provider.
  private async completeAuthentication(
    provider: OAuthProvider,
    code: string,
    state: string,
    error: string,
    request: Request,
    response: Response,
    getProfile: (
      code: string,
      transaction: OAuthState,
    ) => Promise<OAuthProfile>,
  ): Promise<void> {
    try {
      const transaction = this.oauthStateService.consume(
        provider,
        state,
        request,
        response,
      );

      if (error || !code) {
        response.redirect(
          this.getClientUrl('/auth/callback', 'authentication_cancelled'),
        );

        return;
      }

      const profile = await getProfile(code, transaction);

      const result = await this.oauthService.authenticate(profile, {
        userAgent: request.get('user-agent'),
        ipAddress: request.ip,
      });

      // Redirects new users to email verification.
      if (result.status === 'VERIFICATION_REQUIRED') {
        response.redirect(this.getClientUrl('/verify-oauth-email'));

        return;
      }

      // Stores the refresh token in an HttpOnly cookie.
      this.authCookieService.setRefreshCookie(
        response,
        result.refreshToken,
        result.expiresAt,
      );

      response.redirect(this.getClientUrl('/auth/callback'));
    } catch (error: unknown) {
      this.logger.warn(`${provider} authentication failed`);

      response.redirect(
        this.getClientUrl('/auth/callback', this.resolveError(error)),
      );
    }
  }

  @Get('google')
  @ApiOperation({
    summary: 'Start Google authentication',
  })
  google(@Res() response: Response): void {
    this.startAuthentication(OAuthProvider.GOOGLE, response, (transaction) =>
      this.googleProvider.getAuthorizationUrl(transaction),
    );
  }

  @Get('google/callback')
  @ApiOperation({
    summary: 'Complete Google authentication',
  })
  async googleCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('error') error: string,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    await this.completeAuthentication(
      OAuthProvider.GOOGLE,
      code,
      state,
      error,
      request,
      response,
      (code, transaction) => this.googleProvider.getProfile(code, transaction),
    );
  }

  @Get('facebook')
  @ApiOperation({
    summary: 'Start Facebook authentication',
  })
  facebook(@Res() response: Response): void {
    this.startAuthentication(OAuthProvider.FACEBOOK, response, (transaction) =>
      this.facebookProvider.getAuthorizationUrl(transaction),
    );
  }

  @Get('facebook/callback')
  @ApiOperation({
    summary: 'Complete Facebook authentication',
  })
  async facebookCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('error') error: string,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    await this.completeAuthentication(
      OAuthProvider.FACEBOOK,
      code,
      state,
      error,
      request,
      response,
      (code) => this.facebookProvider.getProfile(code),
    );
  }

  @Post('oauth/verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify OAuth registration email',
  })
  async verifyEmail(
    @Body() dto: VerifyOAuthEmailDto,
  ): Promise<{ message: string }> {
    await this.verificationService.verifyEmail(dto.token);

    return {
      message: 'Email verified successfully. Please sign in.',
    };
  }
}
