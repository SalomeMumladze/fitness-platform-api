import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';

import { AUTH_CONSTANTS } from '../constants/auth.constants';
import type { JwtPayload } from '../types/jwt-payload.type';

@Injectable()
export class TokenService {
  constructor(private readonly jwtService: JwtService) {}

  generateAccessToken(payload: JwtPayload): Promise<string> {
    return this.jwtService.signAsync(payload, {
      expiresIn: AUTH_CONSTANTS.ACCESS_TOKEN_TTL,
    });
  }

  generateRefreshToken(): string {
    return randomBytes(64).toString('hex');
  }

  hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  getRefreshTokenExpiration(): Date {
    return new Date(Date.now() + AUTH_CONSTANTS.REFRESH_TOKEN_TTL * 1000);
  }
}
