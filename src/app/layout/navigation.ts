import type { Permission } from '../api/session';
import type { IconName } from '../shared/components/icon';
import type { Messages } from '../shared/i18n/i18n';

interface NavigationItem {
  path: string;
  label: keyof Pick<Messages['nav'], 'twitch' | 'games' | 'settings' | 'admin'>;
  icon: IconName;
  permission?: Permission;
}

export const ADMIN_PATH = '/admin';

/** The main navigation: on the left, on phones at the bottom. */
export const NAVIGATION: NavigationItem[] = [
  { path: '/twitch', label: 'twitch', icon: 'twitch' },
  { path: '/games-claimer', label: 'games', icon: 'gift' },
  { path: '/settings', label: 'settings', icon: 'gear' },
  { path: ADMIN_PATH, label: 'admin', icon: 'shield', permission: 'manage_server' },
];
