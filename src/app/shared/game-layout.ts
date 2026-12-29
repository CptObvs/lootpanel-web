import { storedChoice } from './stored-choice';

export const GAME_LAYOUTS = ['grid', 'list'] as const;
export const { value: gameLayout, set: setGameLayout } = storedChoice(
  'game-layout',
  GAME_LAYOUTS,
  window.matchMedia?.('(width < 40rem)').matches ? 'list' : 'grid',
);
