import { Injectable, UnauthorizedException } from '@nestjs/common';

import * as argon2 from 'argon2';

import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DeleteAccountService {
  constructor(private readonly prisma: PrismaService) {}

  async deleteAccount(
    userId: string,
    password: string,
  ): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        passwordHash: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive || !user.passwordHash) {
      throw new UnauthorizedException('Unable to verify account.');
    }

    const isPasswordValid = await argon2.verify(user.passwordHash, password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Incorrect password.');
    }

    const result = await this.prisma.user.deleteMany({
      where: {
        id: user.id,
        passwordHash: user.passwordHash,
        isActive: true,
      },
    });

    if (result.count !== 1) {
      throw new UnauthorizedException('Unable to delete account.');
    }

    return {
      message: 'Account deleted successfully.',
    };
  }
}
