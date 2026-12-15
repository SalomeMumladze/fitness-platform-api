import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

import { Role } from 'src/generated/prisma/client';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      user?: { role: Role };
    }>();

    if (!request.user) {
      throw new UnauthorizedException();
    }

    if (request.user.role !== Role.ADMIN) {
      throw new ForbiddenException('Admin access is required.');
    }

    return true;
  }
}
