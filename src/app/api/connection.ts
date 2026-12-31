import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { API_BASE_URL } from './config';

const RETRY_MS = 5_000;

const offline = signal(false);
/** Whether the server cannot be reached, for example without a network. */
export const isOffline = offline.asReadonly();
/** Emits when it can be reached again. */
export const reconnected = new Subject<void>();

let retry: ReturnType<typeof setInterval>;

export function connectionLost(): void {
  if (offline()) return;
  offline.set(true);
  retry = setInterval(check, RETRY_MS);
}

/** Any answer counts, also an error. */
export function connectionFound(): void {
  if (!offline()) return;
  clearInterval(retry);
  offline.set(false);
  reconnected.next();
}

function check(): void {
  if (!offline() || !navigator.onLine || document.visibilityState !== 'visible') return;
  fetch(`${API_BASE_URL}/auth/me`).then(connectionFound, () => {});
}

addEventListener('offline', connectionLost);
addEventListener('online', check);
if (!navigator.onLine) connectionLost();
