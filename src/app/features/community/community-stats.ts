import type { LeaderboardEntry } from '../../shared/instances.service';

/** What all users have collected together, and how much of it is from one of them. */
export function addUp(entries: LeaderboardEntry[], me: LeaderboardEntry) {
  const sum = (of: (entry: LeaderboardEntry) => number) =>
    entries.reduce((total, entry) => total + of(entry), 0);
  return (['games', 'drops', 'points'] as const).map((name) => {
    const total = sum((entry) => entry.total[name]);
    return {
      name,
      total,
      recent: sum(({ last_thirty_days }) => last_thirty_days[name]),
      ownPercent: total > 0 ? Math.round((me.total[name] / total) * 100) : 0,
    };
  });
}
