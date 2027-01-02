import type { LeaderboardEntry } from '../../shared/instances.service';
import { achievementsOf } from './achievements';

describe('achievementsOf', () => {
  it('finds the reached tier and the next goal', () => {
    const loot = {
      games: 10,
      drops: 0,
      points: 2_500_000,
      xp: 0,
      xp_parts: { games: 0, drops: 0, points: 0, visiting: 0, casino: 0 },
    };
    const achievements = achievementsOf({
      user_id: '1',
      username: 'mira',
      flair: null,
      name_color: null,
      badge: null,
      level: { number: 12, starts_at: 0, ends_at: 100 },
      total: loot,
      last_thirty_days: loot,
      stores: 2,
      longest_streak: 3,
      visits: 400,
      depth: 25,
      coins: 0,
    } satisfies LeaderboardEntry);
    expect(achievements.map(({ id, tier, goal }) => [id, tier, goal])).toEqual([
      ['games', 2, 50],
      ['drops', 0, 1],
      ['points', 4, null],
      ['stores', 2, 3],
      ['streak', 1, 7],
      ['level', 2, 20],
      ['visits', 4, null],
      ['depth', 2, 40],
    ]);
  });
});
