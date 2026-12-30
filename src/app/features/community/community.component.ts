import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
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
import { DailyChest } from './components/daily-chest';

const VALUES = ['games', 'drops', 'points'] as const;
const PERIODS = ['last_thirty_days', 'total'] as const;
const REFRESH_MS = 300_000;
const NOTHING = { games: 0, drops: 0, points: 0, xp: 0 };

/** Levels, achievements, a leaderboard and the chat. */
@Component({
  selector: 'app-community',
  imports: [
    AchievementList,
    ChatPanel,
    CommunityStatsPanel,
    CommunityTabs,
    DailyChest,
    ErrorView,
    Icon,
    LoadingView,
    PageHeader,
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
      }
    );
  });
  protected readonly progress = computed(() => {
    const { level, total } = this.me();
    return ((total.xp - level.starts_at) / (level.ends_at - level.starts_at)) * 100;
  });

  protected readonly sort = new TableSort<ReturnType<typeof this.ranked>[number]>({
    xp: ({ loot }) => loot.xp,
    games: ({ loot }) => loot.games,
    drops: ({ loot }) => loot.drops,
    points: ({ loot }) => loot.points,
  });
  /** The best first. Those with the same experience share a place. */
  private readonly ranked = computed(() => {
    const rows = (this.entries.value() ?? [])
      .map((entry) => ({ entry, loot: entry[this.period()], isMe: entry === this.me() }))
      .sort((a, b) => b.loot.xp - a.loot.xp);
    return rows.map((row) => ({
      ...row,
      rank: 1 + rows.filter((other) => other.loot.xp > row.loot.xp).length,
    }));
  });
  protected readonly rows = computed(() => this.sort.apply(this.ranked()));

  constructor() {
    pollWhileVisible(this.entries, REFRESH_MS);
  }

  protected toggle(userId: string): void {
    this.opened.update((opened) => (opened === userId ? '' : userId));
  }
}
