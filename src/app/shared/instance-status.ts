import type { components } from '../api/schema';
import { needsAttention } from './attention';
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

const WAITING: StatusStyle = {
  badge: 'text-good',
  dot: 'border border-good',
  transitional: false,
};

export const displayedStatus = (bot: Instance): keyof typeof STATUS_STYLE => {
  if (bot.crashing) return 'crashing';
  if (bot.waits_for_drops) {
    return bot.points_settings ? 'offline' : bot.claim_settings ? 'sleeping' : 'waiting';
  }
  if (bot.retry_at) return 'retrying';
  return bot.status === 'running' && needsAttention(bot) ? 'blocked' : bot.status;
};

/** Appearance of the statuses. Crashing replaces running for a bot that Docker starts again and
 * again, blocked for one that needs a login. Waiting and retrying replace stopped for one that starts
 * by itself: when there are drops or games, when somebody is live, or after an error. */
export const STATUS_STYLE: Record<
  InstanceStatus | 'crashing' | 'blocked' | 'waiting' | 'sleeping' | 'offline' | 'retrying',
  StatusStyle
> = {
  stopped: {
    badge: 'text-muted',
    dot: 'bg-muted',
    transitional: false,
  },
  starting: TRANSITION,
  running: {
    badge: 'text-good',
    dot: 'bg-good',
    transitional: false,
  },
  stopping: TRANSITION,
  blocked: {
    badge: 'text-warn',
    dot: 'bg-warn',
    transitional: false,
  },
  waiting: WAITING,
  sleeping: WAITING,
  offline: WAITING,
  retrying: {
    badge: 'text-warn',
    dot: 'border border-warn',
    transitional: false,
  },
  crashing: { badge: 'text-bad', dot: 'bg-bad', transitional: false },
};
