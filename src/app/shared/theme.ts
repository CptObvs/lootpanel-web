import { signal } from '@angular/core';

export const THEMES = ['light', 'dark', 'system'] as const;
export type Theme = (typeof THEMES)[number];

/** public/theme.js reads it before the app starts. */
const STORAGE_KEY = 'theme';

const root = document.documentElement;
const saved = localStorage.getItem(STORAGE_KEY) as Theme;
const current = signal<Theme>(THEMES.includes(saved) ? saved : 'system');
export const theme = current.asReadonly();

/** The colours follow by themselves, see light-dark() in styles.css. */
export function setTheme(value: Theme): void {
  localStorage.setItem(STORAGE_KEY, value);
  root.dataset['theme'] = value;
  current.set(value);
}
