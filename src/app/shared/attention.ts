import { t } from './i18n/i18n';
import type { GameStore, Instance } from './miner-types';

/** The bot stopped with an error, or it runs but keeps crashing. */
export const isBroken = ({ status, last_error, crashing }: Instance): boolean =>
  crashing || (status === 'stopped' && last_error !== null);

/** The store that is open in the bot's browser for the user to log in. */
export const waitingStore = ({ login_store, store_logins }: Instance): GameStore | undefined =>
  login_store ?? store_logins.find(({ state }) => state === 'waiting')?.store;

/** The Kick miner runs, but nobody has logged it in. */
export const waitsForKick = ({ kick_login }: Instance): boolean => kick_login?.signed_in === false;

/** The bot cannot go on by itself: it is broken or waits for a login. */
export const needsAttention = (instance: Instance): boolean =>
  instance.activation_code !== null ||
  waitsForKick(instance) ||
  !!waitingStore(instance) ||
  isBroken(instance);

/** E.g. "1 of 3 running · 1 bot needs you". */
export function summarize(instances: Instance[]): string {
  const total = instances.length;
  const running = instances.filter(({ status }) => status === 'running').length;
  const attention = instances.filter(needsAttention).length;
  const state = t().bot.summary(running, total);
  return attention > 0 ? `${state} · ${t().nav.needAttention(attention)}` : state;
}
