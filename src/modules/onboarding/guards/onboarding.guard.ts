import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { PrismaService } from '../../../prisma/prisma.service';

import type { AuthenticatedUser } from '../../../auth/types/authenticated-user.type';

import { SKIP_ONBOARDING_KEY } from '../decorators/skip-onboarding.decorator';

type AuthenticatedRequest = Request & {
  user?: AuthenticatedUser;
};

@Injectable()
export class OnboardingGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const skipOnboarding = this.reflector.getAllAndOverride<boolean>(
      SKIP_ONBOARDING_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (skipOnboarding) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const userId = request.user?.id;

    if (!userId) {
      throw new UnauthorizedException();
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        isActive: true,
        onboardingCompletedAt: true,
      },
    });

    if (!user?.isActive) {
      throw new ForbiddenException('Access denied.');
    }

    if (!user.onboardingCompletedAt) {
      throw new ForbiddenException({
        message: 'Please complete onboarding first.',
        code: 'ONBOARDING_REQUIRED',
      });
    }

    return true;
  }
}
