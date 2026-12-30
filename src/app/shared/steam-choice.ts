import type { Instance, InstanceUpdate, SteamGame } from './miner-types';

type Choice = Pick<Instance, 'games' | 'skip_games'>;

/** Without a choice, a Steam bot takes everything. */
export const isWanted = ({ games, skip_games }: Choice, { app_id }: SteamGame): boolean =>
  games.length === 0 || games.includes(String(app_id)) !== !!skip_games;

/** Whether the bot also collects the cards of games that it finds later. */
export const takesNewGames = ({ games, skip_games }: Choice): boolean =>
  games.length === 0 || !!skip_games;

/** Not a game. It stands for "none", because an empty list means everything. */
const NO_GAME = '0';

/** How to save which games are wanted. The server knows either the wanted ones or those to leave out. */
export function toChoice(wanted: SteamGame[], all: SteamGame[], newOnes: boolean): InstanceUpdate {
  const chosen = newOnes ? all.filter((game) => !wanted.includes(game)) : wanted;
  const games = chosen.map(({ app_id }) => String(app_id));
  return { skip_games: newOnes, games: newOnes || games.length > 0 ? games : [NO_GAME] };
}
