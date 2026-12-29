import type { LeaderboardEntry } from '../../shared/instances.service';
import { addUp, nextGoal } from './community-stats';

describe('community stats', () => {
  it('finds the next round number', () => {
    expect([0, 9, 10, 25, 60, 100, 999, 1000].map(nextGoal)).toEqual([
      10, 10, 25, 50, 100, 250, 1000, 2500,
    ]);
  });

  it('adds up what everyone has collected', () => {
    const entry = (games: number, drops: number) =>
      ({
        total: { games, drops, points: 100, xp: 0 },
        last_thirty_days: { games: 1, drops: 0, points: 50, xp: 0 },
      }) as LeaderboardEntry;
    expect(addUp([entry(8, 3), entry(4, 0)])).toEqual({
      games: 12,
      goal: 25,
      loot: [
        { name: 'games', total: 12, recent: 2 },
        { name: 'drops', total: 3, recent: 0 },
        { name: 'points', total: 200, recent: 100 },
      ],
    });
    expect(addUp([]).goal).toBe(10);
  });
});
