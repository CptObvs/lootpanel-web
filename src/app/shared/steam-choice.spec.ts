import type { SteamGame } from './miner-types';
import { isWanted, takesNewGames, toChoice } from './steam-choice';

const [portal, hades, celeste] = [1, 2, 3].map((app_id) => ({ app_id }) as SteamGame);
const all = [portal, hades, celeste];

describe('toChoice', () => {
  it.each([
    { wanted: all, newOnes: true },
    { wanted: [hades], newOnes: true },
    { wanted: [], newOnes: true },
    { wanted: [hades, celeste], newOnes: false },
    { wanted: all, newOnes: false },
    { wanted: [], newOnes: false },
  ])('keeps the choice %o', ({ wanted, newOnes }) => {
    const { games, skip_games } = toChoice(wanted, all, newOnes);
    const saved = { games: games!, skip_games: skip_games! };
    expect(all.filter((game) => isWanted(saved, game))).toEqual(wanted);
    expect(takesNewGames(saved)).toBe(newOnes);
  });
});
