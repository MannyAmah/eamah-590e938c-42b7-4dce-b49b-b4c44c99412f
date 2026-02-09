import { Router } from '@angular/router';
import { AuthService, Role } from './auth.service';

/**
 * Maps a user role to the correct dashboard route.
 */
export function getDashboardRouteForRole(role: Role | null): string {
  switch (role) {
    case 'Owner':
      return '/owner-dashboard';
    case 'Admin':
      return '/admin-dashboard';
    case 'Viewer':
      return '/viewer-dashboard';
    default:
      return '/login';
  }
}

/**
 * Navigates to the correct dashboard based on the user's role.
 */
export function navigateToDashboard(router: Router, auth: AuthService): void {
  const route = getDashboardRouteForRole(auth.role());
  router.navigate([route]);
}
