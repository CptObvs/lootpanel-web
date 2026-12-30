import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  auth.wantedPage = state.url;
  if (!auth.isLoggedIn()) return router.createUrlTree(['/login']);

  // Validate token only once per session (on first navigation after reload)
  const isValid = await auth.validateToken();
  if (!isValid) {
    auth.endSession();
    return router.createUrlTree(['/login']);
  }

  return true;
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.can('manage_server')) return true;
  return router.createUrlTree(['/bots']);
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isLoggedIn()) return router.createUrlTree(['/bots']);
  return true;
};
