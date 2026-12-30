import { isActive, needsAttention } from '../../shared/attention';
import type { Instance } from '../../shared/miner-types';

export const BOT_STATES = ['all', 'on', 'off', 'attention'] as const;
type BotState = (typeof BOT_STATES)[number];

export interface MinerFilter {
  /** Part of the miner's name or its Twitch name. */
  text: string;
  state: BotState;
}

const HAS_STATE: Record<BotState, (bot: Instance) => boolean> = {
  all: () => true,
  on: isActive,
  off: (bot) => !isActive(bot),
  attention: needsAttention,
};

/** @param name the name shown for the miner */
export function matchesMiner(
  instance: Instance,
  name: string,
  { text, state }: MinerFilter,
): boolean {
  if (!HAS_STATE[state](instance)) return false;
  const query = text.trim().toLowerCase();
  return [instance.twitch_username, name].some((value) =>
    (value ?? '').toLowerCase().includes(query),
  );
}
