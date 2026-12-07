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
  Delete,
} from '@nestjs/common';

import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

import type { Request, Response } from 'express';

import { AuthService } from './auth.service';

import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';

import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';

import { AUTH_CONSTANTS } from './constants/auth.constants';

import type { AuthenticatedUser } from './types/authenticated-user.type';

import { AuthCookieService } from './services/auth-cookie.service';
import { PasswordResetService } from './services/password-reset.service';
import { DeleteAccountService } from './services/delete-account.service';

import { SkipOnboarding } from '../modules/onboarding/decorators/skip-onboarding.decorator';

@ApiTags('Authentication')
@SkipOnboarding()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly authCookieService: AuthCookieService,
    private readonly passwordResetService: PasswordResetService,
    private readonly deleteAccountService: DeleteAccountService,
  ) {}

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

    this.authCookieService.setRefreshCookie(
      response,
      result.refreshToken,
      result.expiresAt,
    );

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
  @ApiOperation({ summary: 'Refresh current session' })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const refreshToken: unknown =
      request.cookies?.[AUTH_CONSTANTS.REFRESH_COOKIE_NAME];

    if (typeof refreshToken !== 'string' || !refreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    const result = await this.authService.refresh(refreshToken);

    this.authCookieService.setRefreshCookie(
      response,
      result.refreshToken,
      result.expiresAt,
    );

    return {
      message: 'Session refreshed successfully',
      user: result.user,
      accessToken: result.accessToken,
      tokenType: 'Bearer',
      expiresIn: AUTH_CONSTANTS.ACCESS_TOKEN_TTL,
    };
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

    this.authCookieService.clearRefreshCookie(response);

    return {
      message: 'Logout successful',
    };
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request a password reset link' })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.passwordResetService.requestReset(dto.email);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset user password' })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.passwordResetService.resetPassword(
      dto.token,
      dto.password,
    );

    this.authCookieService.clearRefreshCookie(response);

    return result;
  }

  @Delete('account')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Permanently delete current user account' })
  async deleteAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: DeleteAccountDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.deleteAccountService.deleteAccount(
      user.id,
      dto.password,
    );

    this.authCookieService.clearRefreshCookie(response);

    return result;
  }
}
