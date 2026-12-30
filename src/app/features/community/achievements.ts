import type { SpriteName } from '../../shared/sprites';
import type { LeaderboardEntry } from '../../shared/instances.service';

export const TIERS = ['bronze', 'silver', 'gold', 'diamond'] as const;

interface AchievementInfo {
  sprite: SpriteName;
  /** What each tier takes. The last ones are for months. */
  goals: [number, number, number, number];
  value: (entry: LeaderboardEntry) => number;
}

const ACHIEVEMENTS = {
  games: { sprite: 'handheld', goals: [1, 10, 50, 200], value: ({ total }) => total.games },
  drops: { sprite: 'parachute', goals: [1, 10, 50, 200], value: ({ total }) => total.drops },
  points: {
    sprite: 'coin',
    goals: [10_000, 100_000, 500_000, 2_000_000],
    value: ({ total }) => total.points,
  },
  stores: { sprite: 'ticket', goals: [1, 2, 3, 4], value: ({ stores }) => stores },
  streak: {
    sprite: 'chest',
    goals: [3, 7, 30, 100],
    value: ({ longest_streak }) => longest_streak,
  },
  level: { sprite: 'star', goals: [5, 10, 20, 30], value: ({ level }) => level.number },
  visits: { sprite: 'heart', goals: [7, 30, 100, 365], value: ({ visits }) => visits },
  locks: { sprite: 'vault', goals: [1, 10, 50, 200], value: ({ locks }) => locks },
  depth: { sprite: 'pickaxe', goals: [10, 25, 40, 55], value: ({ depth }) => depth },
} satisfies Record<string, AchievementInfo>;

export type AchievementId = keyof typeof ACHIEVEMENTS;

export interface Achievement {
  id: AchievementId;
  sprite: SpriteName;
  value: number;
  /** Number of reached tiers. */
  tier: number;
  /** For the next tier, null after the last one. */
  goal: number | null;
  goals: readonly number[];
}

export function achievementsOf(entry: LeaderboardEntry): Achievement[] {
  return (Object.entries(ACHIEVEMENTS) as [AchievementId, AchievementInfo][]).map(
    ([id, { sprite, goals, value }]) => {
      const reached = value(entry);
      const tier = goals.filter((goal) => reached >= goal).length;
      return { id, sprite, value: reached, tier, goal: goals[tier] ?? null, goals };
    },
  );
}
