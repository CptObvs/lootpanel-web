import { computed, signal } from '@angular/core';
import { de } from './de';
import { en } from './en';

export type Messages = typeof en;

const MESSAGES = { de, en } satisfies Record<string, Messages>;
export type Language = keyof typeof MESSAGES;
export const LANGUAGES = Object.keys(MESSAGES) as Language[];

const STORAGE_KEY = 'language';

const isLanguage = (value: string | null): value is Language =>
  value !== null && Object.hasOwn(MESSAGES, value);

function initialLanguage(): Language {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (isLanguage(saved)) return saved;
  const [preferred] = navigator.language.split('-');
  return isLanguage(preferred) ? preferred : 'en';
}

const current = signal(initialLanguage());
export const language = current.asReadonly();

export function setLanguage(value: Language): void {
  localStorage.setItem(STORAGE_KEY, value);
  current.set(value);
}

/** The texts in the chosen language, e.g. `t().common.save`. Everything that reads them updates. */
export const t = computed<Messages>(() => MESSAGES[language()]);

/** For dates and numbers. Keeps the region of the browser if it speaks the same language. */
export const locale = computed(() =>
  navigator.language.startsWith(language()) ? navigator.language : language(),
);

/** The server speaks English. Messages without a translation stay as they are. */
export const translateServerMessage = (message: string): string => t().server[message] ?? message;
