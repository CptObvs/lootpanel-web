import type { components } from '../api/schema';
import type { Instance } from './miner-types';

export type InstanceStatus = components['schemas']['InstanceStatus'];

interface StatusStyle {
  badge: string;
  dot: string;
  /** The server is working on it; there is nothing to click until the outcome arrives. */
  transitional: boolean;
}

const TRANSITION: StatusStyle = {
  badge: 'text-warn',
  dot: 'animate-spin border border-warn border-t-transparent',
  transitional: true,
};

export const displayedStatus = (bot: Instance): keyof typeof STATUS_STYLE => {
  if (bot.crashing) return 'crashing';
  if (bot.waits_for_drops) return 'waiting';
  return bot.retry_at ? 'retrying' : bot.status;
};

/** Appearance of the statuses. Crashing replaces running for a bot that Docker starts again and
 * again. Waiting and retrying replace stopped for one that starts by itself: when there are drops,
 * or after an error. */
export const STATUS_STYLE: Record<
  InstanceStatus | 'crashing' | 'waiting' | 'retrying',
  StatusStyle
> = {
  stopped: { badge: 'text-muted', dot: 'bg-muted', transitional: false },
  starting: TRANSITION,
  running: { badge: 'text-good', dot: 'bg-good', transitional: false },
  stopping: TRANSITION,
  waiting: { badge: 'text-good', dot: 'border border-good', transitional: false },
  retrying: { badge: 'text-warn', dot: 'border border-warn', transitional: false },
  crashing: { badge: 'text-bad', dot: 'bg-bad', transitional: false },
};
