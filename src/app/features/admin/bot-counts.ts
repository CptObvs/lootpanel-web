import type { Instance } from '../../shared/miner-types';

export interface BotCount {
  running: number;
  total: number;
}

/** Number of bots by the id of their owner. */
export function countBots(instances: Instance[]): Map<string, BotCount> {
  const counts = new Map<string, BotCount>();
  for (const { user_id, status } of instances) {
    const count = counts.get(user_id) ?? { running: 0, total: 0 };
    count.total++;
    if (status === 'running') count.running++;
    counts.set(user_id, count);
  }
  return counts;
}
