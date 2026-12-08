import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';

import { UsersModule } from '../users/users.module';
import { MailModule } from '../mail/mail.module';
import { OnboardingModule } from '../modules/onboarding/onboarding.module';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

import { TokenService } from './services/token.service';
import { SessionService } from './services/session.service';
import { AuthCookieService } from './services/auth-cookie.service';
import { PasswordResetService } from './services/password-reset.service';
import { DeleteAccountService } from './services/delete-account.service';

import { OAuthController } from './oauth/controllers/oauth.controller';
import { OAuthService } from './oauth/services/oauth.service';
import { OAuthStateService } from './oauth/services/oauth-state.service';

import { GoogleProvider } from './oauth/providers/google.providers';
import { FacebookProvider } from './oauth/providers/facebook.provider';

import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

import { OnboardingGuard } from '../modules/onboarding/guards/onboarding.guard';
import { OAuthVerificationService } from './oauth/services/oauth-verification.service';

@Module({
  imports: [
    UsersModule,
    MailModule,
    OnboardingModule,

    PassportModule.register({
      defaultStrategy: 'jwt',
    }),

    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: {
          algorithm: 'HS256',
        },
      }),
    }),
  ],

  controllers: [AuthController, OAuthController],

  providers: [
    AuthService,
    TokenService,
    SessionService,
    AuthCookieService,
    PasswordResetService,
    DeleteAccountService,

    OAuthService,
    OAuthStateService,
    GoogleProvider,
    FacebookProvider,
    OAuthVerificationService,

    JwtStrategy,

    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useExisting: OnboardingGuard,
    },
  ],
})
export class AuthModule {}
