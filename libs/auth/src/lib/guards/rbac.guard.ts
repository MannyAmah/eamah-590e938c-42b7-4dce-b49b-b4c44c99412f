// libs/auth/src/lib/guards/rbac.guard.ts
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { PERMISSIONS_KEY } from '../constants';

type MembershipRow = {
  userId: string;
  organizationId: string;
  role: string;
};

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly dataSource: DataSource,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [ctx.getHandler(), ctx.getClass()],
    );

    // No @RequirePermissions decorator — allow access
    if (!requiredPermissions || requiredPermissions.length === 0) return true;

    const req = ctx.switchToHttp().getRequest();
    const user = req.user;

    if (!user) throw new ForbiddenException('Not authenticated');

    const actorId = user.userId ?? user.id ?? user.sub;
    if (!actorId) throw new ForbiddenException('Invalid auth context');

    // Resolve organizationId:
    // 1) route param, 2) body, 3) query, 4) infer from task id if present
    let organizationId: string | undefined =
      req.params?.organizationId ??
      req.body?.organizationId ??
      req.query?.organizationId;

    // If org not provided and this is a task-by-id route, infer org from task row
    if (!organizationId && req.params?.id) {
      const taskRows = await this.dataSource.query(
        `SELECT id, organizationId, createdById FROM tasks WHERE id = ?`,
        [req.params.id],
      );

      if (taskRows?.length) {
        organizationId = taskRows[0].organizationId;
        // attach for downstream use (service/optional checks/audit)
        req.resource = { taskId: taskRows[0].id, createdById: taskRows[0].createdById };
      }
    }

    if (!organizationId) throw new ForbiddenException('Organization context required');

    // Find membership in org
    const membershipRows: MembershipRow[] = await this.dataSource.query(
      `SELECT userId, organizationId, role
       FROM memberships
       WHERE userId = ? AND organizationId = ?`,
      [actorId, organizationId],
    );

    if (!membershipRows || membershipRows.length === 0) {
      throw new ForbiddenException('Not a member of this organization');
    }

    const membership = membershipRows[0];

    const rolesToCheck = this.getRolesWithInheritance(membership.role);

    // Fetch all permission keys for roles (single query)
    const placeholders = rolesToCheck.map(() => '?').join(',');
    const permRows: Array<{ key: string }> = await this.dataSource.query(
      `SELECT DISTINCT p.key as key
       FROM role_permissions rp
       INNER JOIN permissions p ON p.id = rp.permissionId
       WHERE rp.role IN (${placeholders})`,
      [...rolesToCheck],
    );

    const effectivePerms = new Set((permRows ?? []).map((r) => r.key));

    for (const required of requiredPermissions) {
      if (!effectivePerms.has(required)) {
        throw new ForbiddenException(`Missing required permission: ${required}`);
      }
    }

    // Attach context for services + audit interceptor
    req.membership = membership;
    req.rbacContext = {
      actorId,
      organizationId,
      role: membership.role,
      rolesToCheck,
      requiredPermissions,
      effectivePermissions: Array.from(effectivePerms),
    };

    return true;
  }

  private getRolesWithInheritance(role: string): string[] {
    switch (role) {
      case 'Owner':
        return ['Owner', 'Admin', 'Viewer'];
      case 'Admin':
        return ['Admin', 'Viewer'];
      default:
        return [role];
    }
  }
}