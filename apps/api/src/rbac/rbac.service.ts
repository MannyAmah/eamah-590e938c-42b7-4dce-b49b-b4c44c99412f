//apps/api/src/rbac/rbac.service.ts
import { Injectable } from '@nestjs/common';
import { Role, Permission } from '@nx-tmp/data';

@Injectable()
export class RbacService {
  // Role inheritance: Owner > Admin > Viewer
  private readonly roleHierarchy: Record<Role, Role[]> = {
    [Role.OWNER]: [Role.OWNER, Role.ADMIN, Role.VIEWER],
    [Role.ADMIN]: [Role.ADMIN, Role.VIEWER],
    [Role.VIEWER]: [Role.VIEWER],
  };

  // Permission mapping for each role
  private readonly rolePermissions: Record<Role, Permission[]> = {
    [Role.OWNER]: [
      Permission.TASKS_CREATE,
      Permission.TASKS_READ,
      Permission.TASKS_UPDATE,
      Permission.TASKS_DELETE,
      Permission.AUDIT_READ,
      Permission.ORGANIZATION_MANAGE,
    ],
    [Role.ADMIN]: [
      Permission.TASKS_CREATE,
      Permission.TASKS_READ,
      Permission.TASKS_UPDATE,
      Permission.TASKS_DELETE,
      Permission.AUDIT_READ,
    ],
    [Role.VIEWER]: [
      Permission.TASKS_READ,
    ],
  };

  hasPermission(role: Role, requiredPermission: Permission): boolean {
    const permissions = this.rolePermissions[role];
    if (!permissions) return false;
    return permissions.includes(requiredPermission);
  }

  canActAs(actorRole: Role, targetRole: Role): boolean {
    const allowedRoles = this.roleHierarchy[actorRole];
    if (!allowedRoles) return false;
    return allowedRoles.includes(targetRole);
  }

  getPermissionsForRole(role: Role): Permission[] {
    return this.rolePermissions[role] || [];
  }

  getHighestRole(roles: Role[]): Role {
    if (roles.includes(Role.OWNER)) return Role.OWNER;
    if (roles.includes(Role.ADMIN)) return Role.ADMIN;
    if (roles.includes(Role.VIEWER)) return Role.VIEWER;
    return Role.VIEWER;
  }

  canPerformAction(userRole: Role, action: Permission): boolean {
    return this.hasPermission(userRole, action);
  }
}