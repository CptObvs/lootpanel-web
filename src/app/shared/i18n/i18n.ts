import { computed } from '@angular/core';
import { storedChoice } from '../stored-choice';
import { de } from './de';
import { en } from './en';

export type Messages = typeof en;

const MESSAGES = { de, en } satisfies Record<string, Messages>;
export type Language = keyof typeof MESSAGES;
export const LANGUAGES = Object.keys(MESSAGES) as Language[];

const [preferred] = navigator.language.split('-');
export const { value: language, set: setLanguage } = storedChoice(
  'language',
  LANGUAGES,
  LANGUAGES.find((option) => option === preferred) ?? 'en',
);

/** The texts in the chosen language, e.g. `t().common.save`. Everything that reads them updates. */
export const t = computed<Messages>(() => MESSAGES[language()]);

/** For dates and numbers. Keeps the region of the browser if it speaks the same language. */
export const locale = computed(() =>
  navigator.language.startsWith(language()) ? navigator.language : language(),
);

/** The server speaks English. Messages without a translation stay as they are. A "#" stands for a number. */
export function translateServerMessage(message: string): string {
  const { server } = t();
  const [number = ''] = /\d+/.exec(message) ?? [];
  return server[message] ?? server[message.replace(number, '#')]?.replace('#', number) ?? message;
}
