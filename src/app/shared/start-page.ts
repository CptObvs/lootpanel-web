import { storedChoice } from './stored-choice';

export const START_PAGES = ['bots', 'community'] as const;
/** What the address without a path and the logo open. */
export const { value: startPage, set: setStartPage } = storedChoice(
  'start-page',
  START_PAGES,
  'bots',
);
