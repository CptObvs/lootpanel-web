import { t } from './i18n/i18n';
import type { GameStore, Instance } from './miner-types';

/** The bot stopped with an error and does not start again by itself, or it runs but keeps crashing. */
export const isBroken = ({ status, last_error, crashing, retry_at }: Instance): boolean =>
  crashing || (status === 'stopped' && last_error !== null && !retry_at);

/** The store whose captcha the bot shows to the user while claiming. */
export const captchaStore = ({ store_logins }: Instance): GameStore | undefined =>
  store_logins.find(({ state }) => state === 'captcha')?.store;

/** The store that is open in the bot's browser and needs the user: for a login or a captcha. */
export const waitingStore = (instance: Instance): GameStore | undefined =>
  instance.login_store ??
  captchaStore(instance) ??
  instance.store_logins.find(({ state }) => state === 'waiting')?.store;

/** The Kick miner runs, but nobody has logged it in. */
export const waitsForKick = ({ kick_login }: Instance): boolean => kick_login?.signed_in === false;

/** The Steam bot runs, but nobody has logged it in. */
export const waitsForSteam = ({ steam_state }: Instance): boolean =>
  steam_state?.signed_in === false;

/** It is switched on: it works, or will start by itself. */
export const isActive = (bot: Pick<Instance, 'status' | 'waits_for_drops' | 'retry_at'>): boolean =>
  bot.status !== 'stopped' || bot.waits_for_drops || !!bot.retry_at;

/** The bot cannot go on by itself: it is broken, waits for a login or gets no points. */
export const needsAttention = (instance: Instance): boolean =>
  instance.activation_code !== null ||
  waitsForKick(instance) ||
  waitsForSteam(instance) ||
  instance.needs_login ||
  !!waitingStore(instance) ||
  !!instance.idle_since ||
  isBroken(instance);

/** The pinned bot, then those that need the user, then the others, all in their order. */
export const attentionFirst = (bots: Instance[]): Instance[] =>
  [...bots].sort((a, b) => +b.pinned - +a.pinned || +needsAttention(b) - +needsAttention(a));

/** E.g. "1 bot needs you", or nothing, and "1 of 3 active". */
export function summarize(instances: Instance[]): { attention: string; state: string } {
  const attention = instances.filter(needsAttention).length;
  return {
    attention: attention > 0 ? t().nav.needAttention(attention) : '',
    state: t().bot.summary(instances.filter(isActive).length, instances.length),
  };
}
