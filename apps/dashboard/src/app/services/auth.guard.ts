import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { getDashboardRouteForRole } from './role.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) return true;

  router.navigate(['/login']);
  return false;
};

export const ownerGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.role() === 'Owner') return true;

  router.navigate([getDashboardRouteForRole(auth.role())]);
  return false;
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.role() === 'Admin') return true;

  router.navigate([getDashboardRouteForRole(auth.role())]);
  return false;
};

export const viewerGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.role() === 'Viewer') return true;

  router.navigate([getDashboardRouteForRole(auth.role())]);
  return false;
};
