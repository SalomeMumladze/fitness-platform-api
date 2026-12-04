import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

import type { Request, Response, CookieOptions } from 'express';

import { AuthService } from './auth.service';

import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';

import { AUTH_CONSTANTS } from './constants/auth.constants';

import type { AuthenticatedUser } from './types/authenticated-user.type';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

import { PasswordResetService } from './services/password-reset.service';
import { SkipOnboarding } from '../modules/onboarding/decorators/skip-onboarding.decorator';

@ApiTags('Authentication')
@SkipOnboarding()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
    private readonly passwordResetService: PasswordResetService,
  ) {}

  private getCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: AUTH_CONSTANTS.REFRESH_COOKIE_PATH,
    };
  }

  private setRefreshCookie(
    response: Response,
    token: string,
    expiresAt: Date,
  ): void {
    response.cookie(AUTH_CONSTANTS.REFRESH_COOKIE_NAME, token, {
      ...this.getCookieOptions(),
      expires: expiresAt,
    });
  }

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new user' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email and password' })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(
      dto,
      request.get('user-agent'),
      request.ip,
    );

    this.setRefreshCookie(response, result.refreshToken, result.expiresAt);

    return {
      message: 'Login successful',
      user: result.user,
      accessToken: result.accessToken,
      tokenType: 'Bearer',
      expiresIn: AUTH_CONSTANTS.ACCESS_TOKEN_TTL,
    };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    try {
      console.log('[1] Refresh endpoint called');

      const refreshToken: unknown =
        request.cookies?.[AUTH_CONSTANTS.REFRESH_COOKIE_NAME];

      console.log('[2] Cookie exists:', Boolean(refreshToken));

      if (typeof refreshToken !== 'string' || !refreshToken) {
        throw new UnauthorizedException('Refresh token is missing');
      }

      const result = await this.authService.refresh(refreshToken);

      console.log('[3] Auth service completed');

      this.setRefreshCookie(response, result.refreshToken, result.expiresAt);

      console.log('[4] Cookie updated');

      return {
        message: 'Session refreshed successfully',
        user: result.user,
        accessToken: result.accessToken,
        tokenType: 'Bearer',
        expiresIn: AUTH_CONSTANTS.ACCESS_TOKEN_TTL,
      };
    } catch (error) {
      console.error('[REFRESH ERROR]', error);
      throw error;
    }
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user' })
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.me(user.id);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout current session' })
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.authService.logout(user.sessionId);

    response.clearCookie(
      AUTH_CONSTANTS.REFRESH_COOKIE_NAME,
      this.getCookieOptions(),
    );

    return {
      message: 'Logout successful',
    };
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Request a password reset link',
  })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.passwordResetService.requestReset(dto.email);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reset user password',
  })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.passwordResetService.resetPassword(
      dto.token,
      dto.password,
    );

    response.clearCookie(
      AUTH_CONSTANTS.REFRESH_COOKIE_NAME,
      this.getCookieOptions(),
    );

    return result;
  }
}
