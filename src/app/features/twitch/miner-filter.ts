import type { InstanceStatus } from '../../shared/instance-status';
import type { Instance } from '../../shared/miner-types';

export interface MinerFilter {
  /** Part of the miner's name, its Twitch name or its owner's name. */
  text: string;
  status: InstanceStatus | 'all';
}

/** @param names the names shown for the miner and its owner */
export function matchesMiner(
  instance: Instance,
  names: (string | null)[],
  { text, status }: MinerFilter,
): boolean {
  if (status !== 'all' && instance.status !== status) return false;
  const query = text.trim().toLowerCase();
  return [instance.twitch_username, ...names].some((name) =>
    (name ?? '').toLowerCase().includes(query),
  );
}
