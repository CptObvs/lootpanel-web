import type { InstanceStatus } from '../../shared/instance-status';
import type { Instance } from '../../shared/miner-types';

export interface MinerFilter {
  /** Part of the miner's name or its Twitch name. */
  text: string;
  status: InstanceStatus | 'all';
}

/** @param name the name shown for the miner */
export function matchesMiner(
  instance: Instance,
  name: string,
  { text, status }: MinerFilter,
): boolean {
  if (status !== 'all' && instance.status !== status) return false;
  const query = text.trim().toLowerCase();
  return [instance.twitch_username, name].some((value) =>
    (value ?? '').toLowerCase().includes(query),
  );
}
