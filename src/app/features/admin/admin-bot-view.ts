import { signal } from '@angular/core';

export const ADMIN_BOT_VIEWS = ['users', 'list'] as const;
type AdminBotView = (typeof ADMIN_BOT_VIEWS)[number];

const STORAGE_KEY = 'admin-bot-view';

const current = signal<AdminBotView>(
  localStorage.getItem(STORAGE_KEY) === 'list' ? 'list' : 'users',
);
/** Whether the bots of all users are grouped. Kept in the browser. */
export const adminBotView = current.asReadonly();

export function setAdminBotView(value: AdminBotView): void {
  localStorage.setItem(STORAGE_KEY, value);
  current.set(value);
}
