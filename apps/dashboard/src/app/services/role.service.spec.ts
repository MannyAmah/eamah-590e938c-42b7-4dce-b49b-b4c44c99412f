import { getDashboardRouteForRole } from './role.service';

describe('getDashboardRouteForRole', () => {
  it('should return /owner-dashboard for Owner role', () => {
    expect(getDashboardRouteForRole('Owner')).toBe('/owner-dashboard');
  });

  it('should return /admin-dashboard for Admin role', () => {
    expect(getDashboardRouteForRole('Admin')).toBe('/admin-dashboard');
  });

  it('should return /viewer-dashboard for Viewer role', () => {
    expect(getDashboardRouteForRole('Viewer')).toBe('/viewer-dashboard');
  });

  it('should return /login for null role', () => {
    expect(getDashboardRouteForRole(null)).toBe('/login');
  });

  it('should return /login for unknown role', () => {
    expect(getDashboardRouteForRole('Unknown' as any)).toBe('/login');
  });
});
