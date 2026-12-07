import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';

import { AuthService } from '../../auth.service';

import { OAUTH_CONSTANTS } from '../constants/oauth.constants';

import type { OAuthProfile, OAuthRequestContext } from '../types/oauth.types';

@Injectable()
export class OAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  // Authenticates a verified OAuth identity.
  async authenticate(profile: OAuthProfile, context: OAuthRequestContext = {}) {
    const userId = await this.resolveUser(profile);

    return this.authService.createAuthenticatedSession(
      userId,
      context.userAgent,
      context.ipAddress,
    );
  }

  // Resolves an existing identity or creates a new account.
  private async resolveUser(profile: OAuthProfile): Promise<string> {
    if (!profile.providerAccountId) {
      throw new UnauthorizedException(OAUTH_CONSTANTS.ERRORS.INVALID_PROFILE);
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const account = await tx.oAuthAccount.findUnique({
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

          return account.user.id;
        }

        const email = profile.email?.trim().toLowerCase();

        if (!email) {
          throw new UnauthorizedException(
            OAUTH_CONSTANTS.ERRORS.EMAIL_REQUIRED,
          );
        }

        if (!profile.emailVerified) {
          throw new UnauthorizedException(
            OAUTH_CONSTANTS.ERRORS.EMAIL_NOT_VERIFIED,
          );
        }

        const existingUser = await tx.user.findUnique({
          where: { email },
          select: { id: true },
        });

        // Prevent unsafe account linking based on email alone.
        if (existingUser) {
          throw new ConflictException(OAUTH_CONSTANTS.ERRORS.ACCOUNT_EXISTS);
        }

        const user = await tx.user.create({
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
      });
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
