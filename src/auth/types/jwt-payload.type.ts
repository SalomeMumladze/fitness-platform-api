import type { Role } from '../../generated/prisma/enums';

export interface JwtPayload {
  sub: string;
  sid: string;
  role: Role;
}
