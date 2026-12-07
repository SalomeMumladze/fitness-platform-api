import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import * as argon2 from 'argon2';

import { Prisma } from '../generated/prisma/client';
import { UsersService } from '../users/users.service';
import { toUserResponse } from '../users/mapper/user.mapper';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

import { TokenService } from './services/token.service';
import { SessionService } from './services/session.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly tokenService: TokenService,
    private readonly sessionService: SessionService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.usersService.findByEmail(dto.email);

    if (existingUser) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    try {
      const user = await this.usersService.create({
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        passwordHash,
      });

      return {
        message: 'Registration successful',
        user: toUserResponse(user),
      };
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }

      throw error;
    }
  }

  async login(dto: LoginDto, userAgent?: string, ipAddress?: string) {
    const user = await this.usersService.findByEmailForAuth(dto.email);

    if (!user || !user.passwordHash || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await argon2.verify(
      user.passwordHash,
      dto.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.createAuthenticatedSession(user.id, userAgent, ipAddress);
  }

  async refresh(refreshToken: string) {
    const session = await this.sessionService.rotate(refreshToken);

    const user = await this.usersService.findById(session.userId);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const accessToken = await this.tokenService.generateAccessToken({
      sub: user.id,
      sid: session.sessionId,
      role: user.role,
    });

    return {
      user: toUserResponse(user),
      accessToken,
      refreshToken: session.refreshToken,
      expiresAt: session.expiresAt,
    };
  }

  async logout(sessionId: string): Promise<void> {
    await this.sessionService.revoke(sessionId);
  }

  async me(userId: string) {
    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return toUserResponse(user);
  }

  // Creates a session for password and OAuth authentication.
  async createAuthenticatedSession(
    userId: string,
    userAgent?: string,
    ipAddress?: string,
  ) {
    const user = await this.usersService.findById(userId);

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account is unavailable');
    }

    const session = await this.sessionService.create(
      user.id,
      userAgent,
      ipAddress,
    );

    const accessToken = await this.tokenService.generateAccessToken({
      sub: user.id,
      sid: session.sessionId,
      role: user.role,
    });

    return {
      user: toUserResponse(user),
      accessToken,
      refreshToken: session.refreshToken,
      expiresAt: session.expiresAt,
    };
  }
}
