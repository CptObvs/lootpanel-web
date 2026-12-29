import { computed, inject, Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import type { components } from '../api/schema';
import { AuthService } from '../core/auth/auth.service';
import { lastingResource } from './lasting-resource';

export type AccountRequest = components['schemas']['AccountRequestResponse'];

/** What people without a login ask the admins for. */
@Service()
export class AccountRequestsService {
  private readonly auth = inject(AuthService);
  readonly requests = lastingResource({
    params: () => this.auth.can('manage_users') || undefined,
    loader: () => request(api.GET('/admin/users/requests')),
  });
  readonly count = computed(() => this.requests.value()?.length ?? 0);

  /** Creates the user, or returns their new password. It cannot be shown again. */
  approve(id: string): Promise<components['schemas']['ApprovalResponse']> {
    return this.answer(
      request(api.POST('/admin/users/requests/{id}/approve', { params: { path: { id } } })),
    );
  }

  reject(id: string): Promise<unknown> {
    return this.answer(
      request(api.DELETE('/admin/users/requests/{id}', { params: { path: { id } } })),
    );
  }

  /** After an error too, because another admin may have been faster. */
  private answer<T>(call: Promise<T>): Promise<T> {
    return call.finally(() => this.requests.reload());
  }
}
