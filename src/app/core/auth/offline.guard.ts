import { inject } from '@angular/core';
import { isOffline } from '../../api/connection';
import { AuthService } from './auth.service';

/** Whether somebody who is logged in cannot reach the server. */
export async function offlineGuard(): Promise<boolean> {
  const auth = inject(AuthService);
  if (!auth.isLoggedIn()) return false;
  // The first request of a visit tells whether there is a connection.
  await auth.validateToken();
  return isOffline();
}
