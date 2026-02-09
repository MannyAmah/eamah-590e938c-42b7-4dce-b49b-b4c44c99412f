import { RbacService } from './rbac.service';
import { Role, Permission } from '@nx-tmp/data';

describe('RbacService', () => {
  let service: RbacService;

  beforeEach(() => {
    service = new RbacService();
  });

  describe('hasPermission', () => {
    it('Owner should have all permissions', () => {
      expect(service.hasPermission(Role.OWNER, Permission.TASKS_CREATE)).toBe(true);
      expect(service.hasPermission(Role.OWNER, Permission.TASKS_READ)).toBe(true);
      expect(service.hasPermission(Role.OWNER, Permission.TASKS_UPDATE)).toBe(true);
      expect(service.hasPermission(Role.OWNER, Permission.TASKS_DELETE)).toBe(true);
      expect(service.hasPermission(Role.OWNER, Permission.AUDIT_READ)).toBe(true);
      expect(service.hasPermission(Role.OWNER, Permission.ORGANIZATION_MANAGE)).toBe(true);
    });

    it('Admin should have all permissions except ORGANIZATION_MANAGE', () => {
      expect(service.hasPermission(Role.ADMIN, Permission.TASKS_CREATE)).toBe(true);
      expect(service.hasPermission(Role.ADMIN, Permission.TASKS_READ)).toBe(true);
      expect(service.hasPermission(Role.ADMIN, Permission.TASKS_UPDATE)).toBe(true);
      expect(service.hasPermission(Role.ADMIN, Permission.TASKS_DELETE)).toBe(true);
      expect(service.hasPermission(Role.ADMIN, Permission.AUDIT_READ)).toBe(true);
      expect(service.hasPermission(Role.ADMIN, Permission.ORGANIZATION_MANAGE)).toBe(false);
    });

    it('Viewer should only have TASKS_READ permission', () => {
      expect(service.hasPermission(Role.VIEWER, Permission.TASKS_READ)).toBe(true);
      expect(service.hasPermission(Role.VIEWER, Permission.TASKS_CREATE)).toBe(false);
      expect(service.hasPermission(Role.VIEWER, Permission.TASKS_UPDATE)).toBe(false);
      expect(service.hasPermission(Role.VIEWER, Permission.TASKS_DELETE)).toBe(false);
      expect(service.hasPermission(Role.VIEWER, Permission.AUDIT_READ)).toBe(false);
      expect(service.hasPermission(Role.VIEWER, Permission.ORGANIZATION_MANAGE)).toBe(false);
    });

    it('should return false for an unknown role', () => {
      expect(service.hasPermission('Unknown' as Role, Permission.TASKS_READ)).toBe(false);
    });
  });

  describe('canActAs', () => {
    it('Owner can act as Owner, Admin, and Viewer', () => {
      expect(service.canActAs(Role.OWNER, Role.OWNER)).toBe(true);
      expect(service.canActAs(Role.OWNER, Role.ADMIN)).toBe(true);
      expect(service.canActAs(Role.OWNER, Role.VIEWER)).toBe(true);
    });

    it('Admin can act as Admin and Viewer but not Owner', () => {
      expect(service.canActAs(Role.ADMIN, Role.ADMIN)).toBe(true);
      expect(service.canActAs(Role.ADMIN, Role.VIEWER)).toBe(true);
      expect(service.canActAs(Role.ADMIN, Role.OWNER)).toBe(false);
    });

    it('Viewer can only act as Viewer', () => {
      expect(service.canActAs(Role.VIEWER, Role.VIEWER)).toBe(true);
      expect(service.canActAs(Role.VIEWER, Role.ADMIN)).toBe(false);
      expect(service.canActAs(Role.VIEWER, Role.OWNER)).toBe(false);
    });

    it('should return false for an unknown actor role', () => {
      expect(service.canActAs('Unknown' as Role, Role.VIEWER)).toBe(false);
    });
  });

  describe('getPermissionsForRole', () => {
    it('should return 6 permissions for Owner', () => {
      const perms = service.getPermissionsForRole(Role.OWNER);
      expect(perms).toHaveLength(6);
      expect(perms).toContain(Permission.ORGANIZATION_MANAGE);
    });

    it('should return 5 permissions for Admin', () => {
      const perms = service.getPermissionsForRole(Role.ADMIN);
      expect(perms).toHaveLength(5);
      expect(perms).not.toContain(Permission.ORGANIZATION_MANAGE);
    });

    it('should return 1 permission for Viewer', () => {
      const perms = service.getPermissionsForRole(Role.VIEWER);
      expect(perms).toHaveLength(1);
      expect(perms).toEqual([Permission.TASKS_READ]);
    });

    it('should return empty array for unknown role', () => {
      const perms = service.getPermissionsForRole('Unknown' as Role);
      expect(perms).toEqual([]);
    });
  });

  describe('getHighestRole', () => {
    it('should return Owner when Owner is present', () => {
      expect(service.getHighestRole([Role.VIEWER, Role.ADMIN, Role.OWNER])).toBe(Role.OWNER);
    });

    it('should return Admin when Admin is the highest', () => {
      expect(service.getHighestRole([Role.VIEWER, Role.ADMIN])).toBe(Role.ADMIN);
    });

    it('should return Viewer when Viewer is the only role', () => {
      expect(service.getHighestRole([Role.VIEWER])).toBe(Role.VIEWER);
    });

    it('should return Viewer for an empty array', () => {
      expect(service.getHighestRole([])).toBe(Role.VIEWER);
    });
  });

  describe('canPerformAction', () => {
    it('should delegate to hasPermission', () => {
      expect(service.canPerformAction(Role.OWNER, Permission.TASKS_DELETE)).toBe(true);
      expect(service.canPerformAction(Role.VIEWER, Permission.TASKS_DELETE)).toBe(false);
      expect(service.canPerformAction(Role.VIEWER, Permission.TASKS_READ)).toBe(true);
    });
  });
});
