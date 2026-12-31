import { filterGames, searchGames, sortGames } from './game-selection';
import type { FreeGame } from './miner-types';

const game = (title: string, values: Partial<FreeGame> = {}): FreeGame => ({
  title,
  store: 'epic',
  state: 'claimed',
  detail: '',
  url: null,
  cover_url: null,
  time: null,
  code: null,
  redeem_on: null,
  redeem_url: null,
  redeemed: false,
  owned_at: null,
  ...values,
});
const titles = (games: FreeGame[]) => games.map(({ title }) => title);

describe('game selection', () => {
  const games = [
    game('Limbo', { time: '2026-02-01' }),
    game('Celeste', { time: '2026-03-01', state: 'open' }),
    game('Fallout', { store: 'prime', code: 'ABC' }),
    game('Inside', { state: 'owned', code: 'DEF', redeemed: true, time: '2026-01-01' }),
  ];

  it('filters what is left to do', () => {
    expect(titles(filterGames(games, 'code'))).toEqual(['Fallout']);
    expect(titles(filterGames(games, 'open'))).toEqual(['Celeste']);
    expect(titles(filterGames(games, 'claimed'))).toEqual(['Limbo', 'Fallout']);
    expect(filterGames(games, 'all')).toEqual(games);
  });

  it('sorts games without a time as the oldest', () => {
    expect(titles(sortGames(games, 'newest'))).toEqual(['Celeste', 'Limbo', 'Inside', 'Fallout']);
    expect(titles(sortGames(games, 'oldest'))).toEqual(['Fallout', 'Inside', 'Limbo', 'Celeste']);
    expect(titles(sortGames(games, 'title'))).toEqual(['Celeste', 'Fallout', 'Inside', 'Limbo']);
  });

  it('searches by title and store', () => {
    expect(titles(searchGames(games, ' LIM ', ''))).toEqual(['Limbo']);
    expect(titles(searchGames(games, '', 'prime'))).toEqual(['Fallout']);
    expect(searchGames(games, 'limbo', 'prime')).toEqual([]);
  });
});
