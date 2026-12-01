import type { Role } from '../../generated/prisma/client';

// sub: user unique identifier, role: user role

export interface JwtPayload {
  sub: string;
  role: Role;
}
