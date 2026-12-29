import type { Permission } from '../api/session';
import type { IconName } from '../shared/components/icon';
import type { Messages } from '../shared/i18n/i18n';

interface NavigationItem {
  path: string;
  label: keyof Pick<Messages['nav'], 'bots' | 'community' | 'settings' | 'admin'>;
  icon: IconName;
  permission?: Permission;
}

export const BOTS_PATH = '/bots';
export const COMMUNITY_PATH = '/community';
export const ADMIN_PATH = '/admin';

/** The main navigation: on the left, on phones at the bottom. */
export const NAVIGATION: NavigationItem[] = [
  { path: BOTS_PATH, label: 'bots', icon: 'grid' },
  { path: COMMUNITY_PATH, label: 'community', icon: 'trophy' },
  { path: '/settings', label: 'settings', icon: 'gear' },
  { path: ADMIN_PATH, label: 'admin', icon: 'shield', permission: 'manage_server' },
];
