import { Service, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { api, HTTP_UNAUTHORIZED } from '../../api/client';
import { ApiError, request } from '../../api/request';
import type { components } from '../../api/schema';
import {
  clearSession,
  loadUser,
  saveToken,
  saveUser,
  type Permission,
  type SessionUser,
  type User,
} from '../../api/session';

type TokenResponse = components['schemas']['TokenResponse'];

@Service()
export class AuthService {
  private readonly router = inject(Router);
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

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const token = await request(
      api.POST('/auth/change-password', {
        body: { current_password: currentPassword, new_password: newPassword },
      }),
    );
    // The old token is invalid from now on.
    saveToken(token.access_token);
  }

  async fetchMe(): Promise<User> {
    const user = await request(api.GET('/auth/me'));
    this.setUser(user);
    this.tokenValidated = true;
    return user;
  }

  /** Only the server can say that a token is invalid. While it restarts, everybody stays logged in. */
  async validateToken(): Promise<boolean> {
    if (this.tokenValidated) return true;
    try {
      await this.fetchMe();
      return true;
    } catch (error) {
      return !(error instanceof ApiError && error.status === HTTP_UNAUTHORIZED);
    }
  }

  logout() {
    clearSession();
    this.userSignal.set(null);
    this.tokenValidated = false;
    this.router.navigate(['/login']);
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
