import { signal } from '@angular/core';

export const GAME_LAYOUTS = ['grid', 'list'] as const;
export type GameLayout = (typeof GAME_LAYOUTS)[number];

const STORAGE_KEY = 'game-layout';

const saved = localStorage.getItem(STORAGE_KEY) as GameLayout;
const current = signal<GameLayout>(
  GAME_LAYOUTS.includes(saved)
    ? saved
    : window.matchMedia?.('(width < 40rem)').matches
      ? 'list'
      : 'grid',
);
export const gameLayout = current.asReadonly();

export function setGameLayout(value: GameLayout): void {
  localStorage.setItem(STORAGE_KEY, value);
  current.set(value);
}
