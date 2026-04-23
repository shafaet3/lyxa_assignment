import { UserRole } from '../../users/schemas/user.schema';

export type JwtPayload = {
  sub: string;
  email: string;
  role: UserRole;
};
