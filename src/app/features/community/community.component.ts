import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { Button } from '../../shared/components/button';
import { ChatPanel } from '../../shared/components/chat-panel';
import { CommunityTabs } from '../../shared/components/community-tabs';
import { ErrorView } from '../../shared/components/error-view';
import { Icon } from '../../shared/components/icon';
import { LoadingView } from '../../shared/components/loading-view';
import { PageHeader } from '../../shared/components/page-header';
import { SortHeader } from '../../shared/components/sort-header';
import { Sprite } from '../../shared/components/sprite';
import { UserName } from '../../shared/components/user-name';
import { t } from '../../shared/i18n/i18n';
import { InstancesService, type LeaderboardEntry } from '../../shared/instances.service';
import { lastingResource } from '../../shared/lasting-resource';
import { formatNumber } from '../../shared/numbers';
import { pollWhileVisible } from '../../shared/polling';
import { TableSort } from '../../shared/table-sort';
import { AchievementList } from './components/achievement-list';
import { CommunityStatsPanel } from './components/community-stats-panel';
import { CommunityHelp } from './components/community-help';
import { DailyChest } from './components/daily-chest';
import { LatestFinds } from './components/latest-finds';
import { SharedGames } from './components/shared-games';

const VALUES = ['games', 'drops', 'points', 'coins'] as const;
const PERIODS = ['last_thirty_days', 'total'] as const;
const REFRESH_MS = 300_000;
const NOTHING = { games: 0, drops: 0, points: 0, xp: 0 };

interface Row {
  entry: LeaderboardEntry;
  values: LeaderboardEntry['total'] & { coins: number };
  isMe: boolean;
  rank: number;
  isFirst: boolean;
}

/** Levels, achievements, a leaderboard and the chat. */
@Component({
  selector: 'app-community',
  imports: [
    AchievementList,
    Button,
    ChatPanel,
    CommunityHelp,
    CommunityStatsPanel,
    CommunityTabs,
    DailyChest,
    ErrorView,
    Icon,
    LoadingView,
    PageHeader,
    LatestFinds,
    SharedGames,
    SortHeader,
    Sprite,
    UserName,
  ],
  templateUrl: './community.component.html',
})
export class CommunityComponent {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly values = VALUES;
  protected readonly periods = PERIODS;
  private readonly instances = inject(InstancesService);
  private readonly auth = inject(AuthService);

  protected readonly entries = lastingResource({ loader: () => this.instances.leaderboard() });
  protected readonly period = signal<(typeof PERIODS)[number]>('last_thirty_days');
  protected readonly isHelpOpen = signal(false);
  /** Whose achievements are open in the table. */
  protected readonly opened = signal('');
  protected readonly levels = computed(
    () => new Map(this.entries.value()?.map(({ user_id, level }) => [user_id, level.number])),
  );

  protected readonly me = computed((): LeaderboardEntry => {
    const user = this.auth.currentUser();
    return (
      this.entries.value()?.find((entry) => entry.user_id === user?.id) ?? {
        user_id: user?.id ?? '',
        username: user?.username ?? '',
        flair: null,
        name_color: null,
        level: { number: 1, starts_at: 0, ends_at: 100 },
        total: NOTHING,
        last_thirty_days: NOTHING,
        stores: 0,
        longest_streak: 0,
        badge: null,
        visits: 0,
        depth: 0,
        coins: 0,
      }
    );
  });
  protected readonly progress = computed(() => {
    const { level, total } = this.me();
    return ((total.xp - level.starts_at) / (level.ends_at - level.starts_at)) * 100;
  });

  protected readonly sort = new TableSort<Row, keyof Row['values']>({
    xp: ({ values }) => values.xp,
    games: ({ values }) => values.games,
    drops: ({ values }) => values.drops,
    points: ({ values }) => values.points,
    coins: ({ values }) => values.coins,
  });
  /** The best first, by experience or what the user sorts by. Those with the same value share a place. */
  private readonly ranked = computed((): Row[] => {
    const column = this.sort.column() ?? 'xp';
    const rows = (this.entries.value() ?? [])
      .map((entry) => ({
        entry,
        values: { ...entry[this.period()], coins: entry.coins },
        isMe: entry === this.me(),
      }))
      .sort((a, b) => b.values.xp - a.values.xp);
    return rows.map((row) => {
      const value = row.values[column];
      const rank = 1 + rows.filter((other) => other.values[column] > value).length;
      return { ...row, rank, isFirst: rank === 1 && value > 0 };
    });
  });
  protected readonly rows = computed(() => this.sort.apply(this.ranked()));

  constructor() {
    pollWhileVisible(this.entries, REFRESH_MS);
  }

  protected toggle(userId: string): void {
    this.opened.update((opened) => (opened === userId ? '' : userId));
  }
}
