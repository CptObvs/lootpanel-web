import type { LeaderboardEntry } from '../../shared/instances.service';

const STEPS = [1, 2.5, 5];

/** The next round number of games: 10, 25, 50, 100, 250 and so on. */
export function nextGoal(games: number): number {
  for (let power = 10; ; power *= 10) {
    const goal = STEPS.map((step) => step * power).find((value) => value > games);
    if (goal) return goal;
  }
}

/** What all users have collected together. */
export function addUp(entries: LeaderboardEntry[]) {
  const sum = (of: (entry: LeaderboardEntry) => number) =>
    entries.reduce((total, entry) => total + of(entry), 0);
  const games = sum(({ total }) => total.games);
  return {
    goal: nextGoal(games),
    loot: (['games', 'drops', 'points'] as const).map((name) => ({
      name,
      total: sum(({ total }) => total[name]),
      recent: sum(({ last_thirty_days }) => last_thirty_days[name]),
    })),
    games,
  };
}
