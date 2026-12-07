import { BadRequestException, Injectable, Logger } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';

import * as argon2 from 'argon2';

import { PrismaService } from '../../prisma/prisma.service';
import { MailService } from '../../mail/mail.service';

import { AUTH_CONSTANTS } from '../constants/auth.constants';

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly mailService: MailService,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async requestReset(email: string) {
    const response = {
      message: 'If an account exists, a password reset link will be sent.',
    };

    const user = await this.prisma.user.findUnique({
      where: {
        email: email.trim().toLowerCase(),
      },
      select: {
        id: true,
        email: true,
        isActive: true,
        passwordHash: true,
      },
    });

    // Prevent password reset for unknown or inactive accounts.
    if (!user || !user.isActive || !user.passwordHash) {
      return {
        message: 'If an account exists, a password reset link will be sent.',
      };
    }

    const token = randomBytes(
      AUTH_CONSTANTS.PASSWORD_RESET_TOKEN_BYTES,
    ).toString('hex');

    const tokenHash = this.hashToken(token);

    const expiresAt = new Date(
      Date.now() + AUTH_CONSTANTS.PASSWORD_RESET_TOKEN_TTL,
    );

    const resetUrl = new URL(
      '/reset-password',
      this.config.getOrThrow<string>('CLIENT_URL'),
    );

    resetUrl.searchParams.set('token', token);

    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: {
          userId: user.id,
          usedAt: null,
        },
        data: {
          usedAt: new Date(),
        },
      });

      await tx.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });
    });

    try {
      await this.mailService.sendPasswordReset(user.email, resetUrl.toString());
    } catch {
      this.logger.error('Failed to send password reset email');

      await this.prisma.passwordResetToken.updateMany({
        where: {
          tokenHash,
          usedAt: null,
        },
        data: {
          usedAt: new Date(),
        },
      });
    }

    return response;
  }

  async resetPassword(token: string, password: string) {
    const tokenHash = this.hashToken(token);

    const resetToken = await this.prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: {
          gt: new Date(),
        },
        user: {
          isActive: true,
        },
      },
      select: {
        id: true,
        userId: true,
      },
    });

    if (!resetToken) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    await this.prisma.$transaction(async (tx) => {
      const now = new Date();

      const result = await tx.passwordResetToken.updateMany({
        where: {
          id: resetToken.id,
          tokenHash,
          usedAt: null,
          expiresAt: {
            gt: now,
          },
          user: {
            isActive: true,
          },
        },
        data: {
          usedAt: now,
        },
      });

      if (result.count !== 1) {
        throw new BadRequestException(
          'Invalid or expired password reset token',
        );
      }

      const updatedUser = await tx.user.updateMany({
        where: {
          id: resetToken.userId,
          isActive: true,
        },
        data: {
          passwordHash,
        },
      });

      if (updatedUser.count !== 1) {
        throw new BadRequestException('Unable to reset password');
      }

      await tx.passwordResetToken.updateMany({
        where: {
          userId: resetToken.userId,
          usedAt: null,
        },
        data: {
          usedAt: now,
        },
      });

      await tx.session.updateMany({
        where: {
          userId: resetToken.userId,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });
    });

    return {
      message: 'Password reset successful',
    };
  }
}
