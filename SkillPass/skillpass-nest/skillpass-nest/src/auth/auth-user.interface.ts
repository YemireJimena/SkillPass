import { Role } from '../common/enums';

export interface AuthUser {
  id: number;
  email: string;
  role: Role;
}
