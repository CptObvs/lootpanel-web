import { formatBytes } from '../../shared/bytes';
import { formatDateTime } from '../../shared/dates';
import { t, translateServerMessage } from '../../shared/i18n/i18n';
import type { Check } from '../../shared/server.service';

const MILLISECONDS = 1000;

/** What a check has found, in one short sentence. */
export function checkText({ id, level, names, value, ...check }: Check): string {
  const texts = t().checks;
  const error = check.error && translateServerMessage(check.error);
  const list = names.map(translateServerMessage).join(', ');
  if (level === 'unknown') {
    return error ?? (id === 'updates' ? t().updates.notChecked : texts.unknown);
  }
  switch (id) {
    case 'docker':
      return level === 'ok' ? texts.version(list) : (error ?? texts.unreachable);
    case 'database':
      return error ?? formatBytes(value ?? 0);
    case 'disk':
    case 'memory':
      return texts.free(formatBytes(value ?? 0));
    case 'internet':
      return level === 'ok' ? texts.online : texts.offline(list);
    case 'backup':
      return value === null ? texts.noBackup : formatDateTime(new Date(value * MILLISECONDS));
    case 'password':
      return level === 'ok' ? texts.passwordChanged : texts.passwordInUse;
    case 'bot_ui':
      return level === 'ok' ? texts.botUiFine : texts.botUiMissing;
    case 'bots':
      return level === 'ok' ? texts.botsFine : list;
    case 'updates':
      return level === 'ok' ? texts.upToDate : texts.updatesFor(list);
  }
}

/** Where the admin can do something about a check. */
export const CHECK_LINKS: Partial<Record<Check['id'], string>> = {
  disk: '/admin/server',
  memory: '/admin/bots',
  backup: '/admin/server',
  password: '/settings',
  bots: '/admin/bots',
  updates: '/admin/updates',
};
