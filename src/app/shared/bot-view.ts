import { signal } from '@angular/core';

export const BOT_VIEWS = ['list', 'cards'] as const;
export type BotView = (typeof BOT_VIEWS)[number];

const STORAGE_KEY = 'bot-view';

const saved = localStorage.getItem(STORAGE_KEY) as BotView;
const current = signal<BotView>(BOT_VIEWS.includes(saved) ? saved : 'list');
/** How the page with the bots looks. Kept in the browser. */
export const botView = current.asReadonly();

export function setBotView(value: BotView): void {
  localStorage.setItem(STORAGE_KEY, value);
  current.set(value);
}
