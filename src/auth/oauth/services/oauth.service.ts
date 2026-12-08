import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';

import { AuthService } from '../../auth.service';

import { OAuthVerificationService } from './oauth-verification.service';

import { OAUTH_CONSTANTS } from '../constants/oauth.constants';

import type { OAuthProfile, OAuthRequestContext } from '../types/oauth.types';

@Injectable()
export class OAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly verificationService: OAuthVerificationService,
  ) {}

  // Authenticates an existing or verified OAuth identity.
  async authenticate(profile: OAuthProfile, context: OAuthRequestContext = {}) {
    if (!profile.providerAccountId) {
      throw new UnauthorizedException(OAUTH_CONSTANTS.ERRORS.INVALID_PROFILE);
    }

    const account = await this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: profile.provider,
          providerAccountId: profile.providerAccountId,
        },
      },
      select: {
        user: {
          select: {
            id: true,
            isActive: true,
          },
        },
      },
    });

    if (account) {
      if (!account.user.isActive) {
        throw new UnauthorizedException(
          OAUTH_CONSTANTS.ERRORS.ACCOUNT_INACTIVE,
        );
      }

      return this.createSession(account.user.id, context);
    }

    const email = profile.email?.trim().toLowerCase();

    if (!email) {
      throw new UnauthorizedException(OAUTH_CONSTANTS.ERRORS.EMAIL_REQUIRED);
    }

    // Require independent verification for unverified emails.
    if (!profile.emailVerified) {
      await this.verificationService.requestVerification(profile);

      return {
        status: 'VERIFICATION_REQUIRED',
      } as const;
    }

    const userId = await this.createUser(profile, email);

    return this.createSession(userId, context);
  }

  private async createSession(userId: string, context: OAuthRequestContext) {
    const session = await this.authService.createAuthenticatedSession(
      userId,
      context.userAgent,
      context.ipAddress,
    );

    return {
      status: 'AUTHENTICATED',
      ...session,
    } as const;
  }

  // Creates a new account without unsafe email-based linking.
  private async createUser(
    profile: OAuthProfile,
    email: string,
  ): Promise<string> {
    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          firstName: profile.firstName?.trim() || '',
          lastName: profile.lastName?.trim() || '',
          avatarUrl: profile.avatarUrl,
          passwordHash: null,
          emailVerifiedAt: new Date(),

          oauthAccounts: {
            create: {
              provider: profile.provider,
              providerAccountId: profile.providerAccountId,
            },
          },
        },
        select: {
          id: true,
        },
      });

      return user.id;
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(OAUTH_CONSTANTS.ERRORS.ACCOUNT_EXISTS);
      }

      throw error;
    }
  }
}
