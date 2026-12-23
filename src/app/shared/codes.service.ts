import { computed, Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import type { components } from '../api/schema';
import { t } from './i18n/i18n';

export type Code = components['schemas']['InviteCodeResponse'];

const HOURS_PER_DAY = 24;
const EXPIRY_HOURS = [1, 6, 12, 24, 48, 7 * HOURS_PER_DAY];
/** Text, because it is the value of a select. */
export const DEFAULT_EXPIRY_HOURS = '24';

export const expiryOptions = computed(() =>
  EXPIRY_HOURS.map((value) => ({
    value,
    label: value > HOURS_PER_DAY ? t().codes.days(value / HOURS_PER_DAY) : t().codes.hours(value),
  })),
);

/** Opens the registration with the code filled in. */
export const inviteLink = ({ code }: Code): string => `${location.origin}/register?code=${code}`;

/** Usable codes first, then expired ones, used ones last. */
export function sortCodes(codes: Code[]): Code[] {
  const rank = (code: Code) => (code.used_at ? 2 : code.is_valid ? 0 : 1);
  return [...codes].sort((a, b) => rank(a) - rank(b));
}

/** Invite codes. Users see their own, admins see all. */
@Service()
export class CodesService {
  list() {
    return request(api.GET('/codes'));
  }

  generate(expiresInHours: number) {
    return request(api.POST('/codes/generate', { body: { expires_in_hours: expiresInHours } }));
  }

  delete(id: string) {
    return request(api.DELETE('/codes/{id}', { params: { path: { id } } }));
  }
}
