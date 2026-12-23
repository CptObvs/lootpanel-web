import type { FreeGame, GameStore } from './miner-types';

const FILTERS = {
  all: () => true,
  code: ({ code, redeemed }: FreeGame) => !!code && !redeemed,
  open: ({ state }: FreeGame) => state === 'open',
  claimed: ({ state }: FreeGame) => state === 'claimed',
};
export type GameFilter = keyof typeof FILTERS;
export const GAME_FILTERS = Object.keys(FILTERS) as GameFilter[];

/** Games without a time are the oldest. */
const byTime = (a: FreeGame, b: FreeGame) => (a.time ?? '').localeCompare(b.time ?? '');
const ORDERS = {
  newest: (a: FreeGame, b: FreeGame) => byTime(b, a),
  oldest: byTime,
  title: (a: FreeGame, b: FreeGame) => a.title.localeCompare(b.title),
};
export type GameOrder = keyof typeof ORDERS;
export const GAME_ORDERS = Object.keys(ORDERS) as GameOrder[];

export const filterGames = <T extends FreeGame>(games: T[], filter: GameFilter): T[] =>
  games.filter(FILTERS[filter]);

export const sortGames = <T extends FreeGame>(games: T[], order: GameOrder): T[] =>
  [...games].sort(ORDERS[order]);

/** The games of a store, or of all if there is none, whose title contains the text. */
export function searchGames<T extends FreeGame>(
  games: T[],
  text: string,
  store: GameStore | '',
): T[] {
  const wanted = text.trim().toLowerCase();
  return games.filter(
    (game) => (!store || game.store === store) && game.title.toLowerCase().includes(wanted),
  );
}
