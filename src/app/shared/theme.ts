import { storedChoice } from './stored-choice';

export const THEMES = ['light', 'dark', 'system'] as const;
export type Theme = (typeof THEMES)[number];

/** public/theme.js reads it before the app starts. */
const choice = storedChoice('theme', THEMES, 'system');
export const theme = choice.value;

/** The colours follow by themselves, see light-dark() in styles.css. */
export function setTheme(value: Theme): void {
  document.documentElement.dataset['theme'] = value;
  choice.set(value);
}
