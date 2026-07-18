import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    const permissions = this.reflector.getAllAndOverride<string[]>('permissions', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!roles?.length && !permissions?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: { role?: string; roles?: string[]; permissions?: string[] } }>();
    const user = request.user;

    if (roles?.length) {
      const userRoles = (user?.roles ?? [user?.role].filter((role): role is string => Boolean(role))) as string[];
      if (!userRoles.some((role) => roles.includes(role))) {
        return false;
      }
    }

    if (permissions?.length) {
      const userPermissions = user?.permissions ?? [];
      if (!permissions.every((permission) => userPermissions.includes(permission))) {
        return false;
      }
    }

    return true;
  }
}
