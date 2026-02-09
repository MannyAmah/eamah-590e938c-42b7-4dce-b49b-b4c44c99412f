// libs/auth/src/lib/decorators/require-permissions.decorator.ts
import { SetMetadata } from '@nestjs/common';
import { PERMISSIONS_KEY } from '../constants';

/**
 * Decorator that marks an endpoint as requiring specific permissions.
 * Used in conjunction with RbacGuard.
 *
 * @example @RequirePermissions('tasks:create')
 * @example @RequirePermissions('tasks:read', 'tasks:update')
 */
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
