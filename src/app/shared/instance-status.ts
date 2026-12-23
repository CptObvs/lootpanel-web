import type { components } from '../api/schema';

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

/** Appearance of the statuses. Crashing replaces running for a bot that Docker starts again and again. */
export const STATUS_STYLE: Record<InstanceStatus | 'crashing', StatusStyle> = {
  stopped: { badge: 'text-muted', dot: 'bg-muted', transitional: false },
  starting: TRANSITION,
  running: { badge: 'text-good', dot: 'bg-good', transitional: false },
  stopping: TRANSITION,
  crashing: { badge: 'text-bad', dot: 'bg-bad', transitional: false },
};
