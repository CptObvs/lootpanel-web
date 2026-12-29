import { storedChoice } from './stored-choice';

export const BOT_VIEWS = ['list', 'cards'] as const;
/** How the page with the bots looks. */
export const { value: botView, set: setBotView } = storedChoice('bot-view', BOT_VIEWS, 'list');
