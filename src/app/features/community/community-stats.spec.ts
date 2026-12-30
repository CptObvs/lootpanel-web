import type { LeaderboardEntry } from '../../shared/instances.service';
import { addUp } from './community-stats';

describe('community stats', () => {
  it('adds up what everyone has collected', () => {
    const entry = (games: number, drops: number) =>
      ({
        total: { games, drops, points: 100, xp: 0 },
        last_thirty_days: { games: 1, drops: 0, points: 50, xp: 0 },
      }) as LeaderboardEntry;
    expect(addUp([entry(8, 3), entry(4, 0)], entry(4, 0))).toEqual([
      { name: 'games', total: 12, recent: 2, ownPercent: 33 },
      { name: 'drops', total: 3, recent: 0, ownPercent: 0 },
      { name: 'points', total: 200, recent: 100, ownPercent: 50 },
    ]);
    expect(addUp([], entry(0, 0))[0]).toMatchObject({ total: 0, ownPercent: 0 });
  });
});
