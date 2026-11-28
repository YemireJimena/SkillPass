import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Role } from '../common/enums';
import { AuthUser } from './auth-user.interface';

export const IS_PUBLIC_KEY = 'isPublic';
/** Marks a route as not requiring a JWT (a valid token, if sent, is still read). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const ROLES_KEY = 'roles';
/** Restricts a route to the given roles (any authenticated user if omitted). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/** Injects the authenticated user (from the JWT). Undefined on public routes without a token. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser => context.switchToHttp().getRequest().user
);
