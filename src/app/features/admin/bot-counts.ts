import { isActive } from '../../shared/attention';
import type { Instance } from '../../shared/miner-types';

export interface BotCount {
  active: number;
  total: number;
}

/** Number of bots by the id of their owner. */
export function countBots(instances: Instance[]): Map<string, BotCount> {
  const counts = new Map<string, BotCount>();
  for (const bot of instances) {
    const count = counts.get(bot.user_id) ?? { active: 0, total: 0 };
    count.total++;
    if (isActive(bot)) count.active++;
    counts.set(bot.user_id, count);
  }
  return counts;
}
