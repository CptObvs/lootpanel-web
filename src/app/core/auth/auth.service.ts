import { Service, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { api, HTTP_UNAUTHORIZED } from '../../api/client';
import { isOffline } from '../../api/connection';
import { ApiError, request } from '../../api/request';
import type { components } from '../../api/schema';
import {
  clearGame,
  clearSession,
  loadUser,
  saveToken,
  saveUser,
  type Permission,
  type SessionUser,
  type User,
} from '../../api/session';
import { PushService } from '../push.service';

type TokenResponse = components['schemas']['TokenResponse'];

/** The first request of a visit. After this time the app goes on as without a connection. */
const START_TIMEOUT_MS = 5_000;

@Service()
export class AuthService {
  private readonly router = inject(Router);
  /** Where to go after the login. */
  wantedPage = '/';
  private readonly push = inject(PushService);
  private readonly userSignal = signal<SessionUser | null>(loadUser());
  readonly currentUser = this.userSignal.asReadonly();
  readonly isLoggedIn = computed(() => this.userSignal() !== null);
  private tokenValidated = false;

  /** Sessions saved by an older version have no permissions until the user is loaded. */
  can(permission: Permission): boolean {
    return this.userSignal()?.permissions?.includes(permission) ?? false;
  }

  async login(username: string, password: string): Promise<void> {
    const token = await request(
      api.POST('/auth/token', {
        body: { username, password },
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }),
    );
    await this.startSession(token);
  }

  async register(username: string, password: string, registrationCode: string): Promise<void> {
    const token = await request(
      api.POST('/auth/register', {
        body: { username, password, registration_code: registrationCode },
      }),
    );
    await this.startSession(token);
  }

  /** Asks the admins for an account, for people without an invite code. */
  requestAccess(username: string, password: string, note: string): Promise<unknown> {
    return request(api.POST('/auth/request-access', { body: { username, password, note } }));
  }

  /** Asks the admins for a new password. Does not tell whether the user exists. */
  requestPassword(username: string, note: string): Promise<unknown> {
    return request(api.POST('/auth/request-password', { body: { username, note } }));
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const token = await request(
      api.POST('/auth/change-password', {
        body: { current_password: currentPassword, new_password: newPassword },
      }),
    );
    // The old token is invalid from now on.
    saveToken(token.access_token);
    // It has ended the notifications on all devices.
    this.syncPush();
  }

  /** Also the name for the next login. */
  async changeUsername(username: string): Promise<void> {
    this.setUser(await request(api.POST('/auth/change-username', { body: { username } })));
  }

  async fetchMe(signal?: AbortSignal): Promise<User> {
    const user = await request(api.GET('/auth/me', { signal }));
    this.setUser(user);
    this.tokenValidated = true;
    this.syncPush();
    return user;
  }

  /** Only the server can say that a token is invalid. While it restarts, everybody stays logged in. */
  async validateToken(): Promise<boolean> {
    if (this.tokenValidated || isOffline()) return true;
    try {
      await this.fetchMe(AbortSignal.timeout(START_TIMEOUT_MS));
      return true;
    } catch (error) {
      return !(error instanceof ApiError && error.status === HTTP_UNAUTHORIZED);
    }
  }

  async logout(): Promise<void> {
    // Needs the session. Without an answer of the server, the browser has still stopped listening.
    await this.push.turnOff().catch(() => {});
    this.endSession();
    this.wantedPage = '/';
    await this.router.navigate(['/login']);
    // The game saves its state once more when it closes.
    clearGame();
  }

  /** The notifications stay on, for the next login. */
  endSession(): void {
    clearSession();
    this.userSignal.set(null);
    this.tokenValidated = false;
  }

  /** Nobody waits for it, and the next page load tries again. */
  private syncPush(): void {
    this.push.sync().catch(() => {});
  }

  private async startSession(token: TokenResponse): Promise<void> {
    saveToken(token.access_token);
    this.setUser({ id: token.user_id, username: token.username, permissions: [] });
    await this.fetchMe();
  }

  private setUser(user: SessionUser): void {
    saveUser(user);
    this.userSignal.set(user);
  }
}
