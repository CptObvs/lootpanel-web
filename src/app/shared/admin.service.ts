import { Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import type { components } from '../api/schema';

export type { User } from '../api/session';

export type Role = components['schemas']['UserRole'];
export type BannedIP = components['schemas']['BannedIpResponse'];
export type ConnectedIP = components['schemas']['ConnectedIpResponse'];
export type BotUsage = components['schemas']['BotUsage'];
export type UserLimits = components['schemas']['UpdateLimitsRequest'];

@Service()
export class AdminService {
  system() {
    return request(api.GET('/admin/system'));
  }

  usage() {
    return request(api.GET('/admin/system/usage'));
  }

  listUsers() {
    return request(api.GET('/admin/users'));
  }

  /** The password in the answer cannot be shown again. */
  createUser(username: string) {
    return request(api.POST('/admin/users', { body: { username } }));
  }

  updateLimits(userId: string, limits: UserLimits) {
    return request(
      api.PATCH('/admin/users/{id}/limits', { params: { path: { id: userId } }, body: limits }),
    );
  }

  giveCoins(userId: string, amount: number) {
    return request(
      api.POST('/admin/users/{id}/coins', { params: { path: { id: userId } }, body: { amount } }),
    );
  }

  updateBlocked(userId: string, blocked: boolean) {
    return request(
      api.PATCH('/admin/users/{id}/blocked', {
        params: { path: { id: userId } },
        body: { blocked },
      }),
    );
  }

  updateRole(userId: string, role: Role) {
    return request(
      api.PATCH('/admin/users/{id}/role', {
        params: { path: { id: userId } },
        body: { role },
      }),
    );
  }

  resetPassword(userId: string) {
    return request(
      api.POST('/admin/users/{id}/reset-password', { params: { path: { id: userId } } }),
    );
  }

  deleteUser(userId: string) {
    return request(api.DELETE('/admin/users/{id}', { params: { path: { id: userId } } }));
  }

  listBannedIPs() {
    return request(api.GET('/admin/banned-ips'));
  }

  listConnectedIPs() {
    return request(api.GET('/admin/connected-ips'));
  }

  banIP(ip: string, durationHours: number) {
    return request(
      api.POST('/admin/banned-ips', { body: { ip_address: ip, duration_hours: durationHours } }),
    );
  }

  unbanIP(ip: string) {
    return request(api.DELETE('/admin/banned-ips/{ip}', { params: { path: { ip } } }));
  }
}
