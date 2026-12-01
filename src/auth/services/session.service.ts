import { Injectable, UnauthorizedException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { TokenService } from './token.service';

@Injectable()
export class SessionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService,
  ) {}

  async create(userId: string, userAgent?: string, ipAddress?: string) {
    const refreshToken = this.tokenService.generateRefreshToken();

    const session = await this.prisma.session.create({
      data: {
        userId,
        userAgent,
        ipAddress,
        refreshTokenHash: this.tokenService.hashRefreshToken(refreshToken),
        expiresAt: this.tokenService.getRefreshTokenExpiration(),
      },
    });

    return {
      sessionId: session.id,
      refreshToken,
      expiresAt: session.expiresAt,
    };
  }

  async rotate(refreshToken: string) {
    const refreshTokenHash = this.tokenService.hashRefreshToken(refreshToken);

    const session = await this.prisma.session.findFirst({
      where: {
        refreshTokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { isActive: true },
      },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
      },
    });

    if (!session) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    const newRefreshToken = this.tokenService.generateRefreshToken();

    const result = await this.prisma.session.updateMany({
      where: {
        id: session.id,
        refreshTokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { isActive: true },
      },
      data: {
        refreshTokenHash: this.tokenService.hashRefreshToken(newRefreshToken),
      },
    });

    if (result.count !== 1) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return {
      sessionId: session.id,
      userId: session.userId,
      refreshToken: newRefreshToken,
      expiresAt: session.expiresAt,
    };
  }

  async revoke(sessionId: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: {
        id: sessionId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }
}
