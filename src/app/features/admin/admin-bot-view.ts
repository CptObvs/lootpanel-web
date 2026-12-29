import { storedChoice } from '../../shared/stored-choice';

export const ADMIN_BOT_VIEWS = ['users', 'list'] as const;
/** Whether the bots of all users are grouped. */
export const { value: adminBotView, set: setAdminBotView } = storedChoice(
  'admin-bot-view',
  ADMIN_BOT_VIEWS,
  'users',
);
