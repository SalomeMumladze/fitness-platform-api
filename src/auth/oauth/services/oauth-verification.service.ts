import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';

import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';

import { MailService } from '../../../mail/mail.service';

import { OAUTH_CONSTANTS } from '../constants/oauth.constants';
import type { OAuthProfile } from '../types/oauth.types';

@Injectable()
export class OAuthVerificationService {
  private readonly logger = new Logger(OAuthVerificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly mailService: MailService,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  // Creates a pending registration and sends a verification email.
  async requestVerification(profile: OAuthProfile): Promise<void> {
    const email = profile.email?.trim().toLowerCase();

    if (!email || !profile.providerAccountId) {
      throw new BadRequestException(OAUTH_CONSTANTS.ERRORS.EMAIL_REQUIRED);
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException(OAUTH_CONSTANTS.ERRORS.ACCOUNT_EXISTS);
    }

    const identity = {
      provider: profile.provider,
      providerAccountId: profile.providerAccountId,
    };

    const pending = await this.prisma.pendingOAuthRegistration.findUnique({
      where: {
        provider_providerAccountId: identity,
      },
    });

    const now = Date.now();

    // Avoid repeated verification emails.
    if (
      pending &&
      !pending.usedAt &&
      pending.expiresAt.getTime() > now &&
      now - pending.updatedAt.getTime() <
        OAUTH_CONSTANTS.EMAIL_VERIFICATION.RESEND_COOLDOWN
    ) {
      return;
    }

    const token = randomBytes(
      OAUTH_CONSTANTS.EMAIL_VERIFICATION.TOKEN_BYTES,
    ).toString('hex');

    const tokenHash = this.hashToken(token);

    const expiresAt = new Date(
      now + OAUTH_CONSTANTS.EMAIL_VERIFICATION.TOKEN_TTL,
    );

    const data = {
      email,
      firstName: profile.firstName,
      lastName: profile.lastName,
      avatarUrl: profile.avatarUrl,
      tokenHash,
      expiresAt,
      usedAt: null,
    };

    await this.prisma.pendingOAuthRegistration.upsert({
      where: {
        provider_providerAccountId: identity,
      },
      create: {
        ...identity,
        ...data,
      },
      update: data,
    });

    const verificationUrl = new URL(
      '/verify-oauth-email',
      this.config.getOrThrow<string>('CLIENT_URL'),
    );

    verificationUrl.hash = new URLSearchParams({
      token,
    }).toString();

    try {
      await this.mailService.sendOAuthVerification(
        email,
        verificationUrl.toString(),
      );
    } catch {
      this.logger.error('Failed to send OAuth verification email');

      await this.prisma.pendingOAuthRegistration.deleteMany({
        where: {
          tokenHash,
          usedAt: null,
        },
      });

      throw new ServiceUnavailableException(
        OAUTH_CONSTANTS.ERRORS.VERIFICATION_EMAIL_FAILED,
      );
    }
  }

  // Consumes the token and creates the verified OAuth account.
  async verifyEmail(token: string): Promise<void> {
    const tokenHash = this.hashToken(token);

    try {
      await this.prisma.$transaction(async (tx) => {
        const now = new Date();

        const pending = await tx.pendingOAuthRegistration.findUnique({
          where: { tokenHash },
        });

        if (!pending || pending.usedAt || pending.expiresAt <= now) {
          throw new BadRequestException(
            OAUTH_CONSTANTS.ERRORS.INVALID_VERIFICATION_TOKEN,
          );
        }

        const consumed = await tx.pendingOAuthRegistration.updateMany({
          where: {
            id: pending.id,
            tokenHash,
            usedAt: null,
            expiresAt: { gt: now },
          },
          data: {
            usedAt: now,
          },
        });

        if (consumed.count !== 1) {
          throw new BadRequestException(
            OAUTH_CONSTANTS.ERRORS.INVALID_VERIFICATION_TOKEN,
          );
        }

        const existingUser = await tx.user.findUnique({
          where: {
            email: pending.email,
          },
          select: { id: true },
        });

        if (existingUser) {
          throw new ConflictException(OAUTH_CONSTANTS.ERRORS.ACCOUNT_EXISTS);
        }

        await tx.user.create({
          data: {
            email: pending.email,
            firstName: pending.firstName?.trim() || '',
            lastName: pending.lastName?.trim() || '',
            avatarUrl: pending.avatarUrl,
            passwordHash: null,
            emailVerifiedAt: now,

            oauthAccounts: {
              create: {
                provider: pending.provider,
                providerAccountId: pending.providerAccountId,
              },
            },
          },
        });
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
