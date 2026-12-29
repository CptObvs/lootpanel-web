import type { Instance } from '../../shared/miner-types';

export interface BotRow {
  owner: string;
  name: string;
  instance: { id: string };
}

/** By owner, then name. Nothing that changes on its own, or rows would move under the cursor. */
export const compareBots = (a: BotRow, b: BotRow): number =>
  a.owner.localeCompare(b.owner) ||
  a.name.localeCompare(b.name) ||
  a.instance.id.localeCompare(b.instance.id);

type BotState = Pick<
  Instance,
  'status' | 'waits_for_drops' | 'retry_at' | 'last_error' | 'crashing'
>;

/** It works, or will start by itself. */
export const isActive = (bot: Pick<Instance, 'status' | 'waits_for_drops' | 'retry_at'>): boolean =>
  bot.status !== 'stopped' || bot.waits_for_drops || !!bot.retry_at;

/** One entry for each owner, with what their bots need together. The bots have to be in order. */
export function groupByOwner<
  T extends {
    owner: string;
    instance: BotState & { user_id: string };
    usage?: { cpu_percent: number; memory_bytes: number };
  },
>(bots: T[]) {
  const byOwner = new Map<string, T[]>();
  for (const bot of bots) {
    const { user_id } = bot.instance;
    byOwner.set(user_id, [...(byOwner.get(user_id) ?? []), bot]);
  }
  return [...byOwner].map(([userId, own]) => ({
    userId,
    owner: own[0].owner,
    bots: own,
    active: own.filter(({ instance }) => isActive(instance)).length,
    problems: own.filter(({ instance }) => instance.last_error || instance.crashing).length,
    cpu: own.reduce((sum, { usage }) => sum + (usage?.cpu_percent ?? 0), 0),
    memory: own.reduce((sum, { usage }) => sum + (usage?.memory_bytes ?? 0), 0),
  }));
}
