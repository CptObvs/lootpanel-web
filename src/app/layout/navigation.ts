import type { Permission } from '../api/session';
import type { Messages } from '../shared/i18n/i18n';
import type { GlyphName } from '../shared/sprites';

interface NavigationItem {
  path: string;
  label: keyof Pick<Messages['nav'], 'bots' | 'community' | 'settings' | 'admin'>;
  glyph: GlyphName;
  permission?: Permission;
}

export const BOTS_PATH = '/bots';
export const COMMUNITY_PATH = '/community';
export const ADMIN_PATH = '/admin';

/** The main navigation: on the left, on phones at the bottom. */
export const NAVIGATION: NavigationItem[] = [
  { path: BOTS_PATH, label: 'bots', glyph: 'bot' },
  { path: COMMUNITY_PATH, label: 'community', glyph: 'cup' },
  { path: '/settings', label: 'settings', glyph: 'cog' },
  { path: ADMIN_PATH, label: 'admin', glyph: 'key', permission: 'manage_server' },
];
