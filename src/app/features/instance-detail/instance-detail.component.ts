import { Component, computed, effect, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ErrorView } from '../../shared/components/error-view';
import { BotSlot, moodOf } from '../../shared/components/bot-slot';
import { Button } from '../../shared/components/button';
import { Icon } from '../../shared/components/icon';
import { InstanceActions } from '../../shared/components/instance-actions';
import { InstanceNotices } from '../../shared/components/instance-notices';
import { InstanceSetup } from '../../shared/components/instance-setup';
import { InstanceUsage } from '../../shared/components/instance-usage';
import { LoadingView } from '../../shared/components/loading-view';
import { StatusBadge } from '../../shared/components/status-badge';
import { UptimeTimer } from '../../shared/components/uptime-timer';
import { ClipboardService } from '../../shared/clipboard.service';
import { Console } from '../../shared/console/console';
import { formatDateTime } from '../../shared/dates';
import { injectFreeGames } from '../../shared/results';
import { InstanceList } from '../../shared/instance-list';
import { t } from '../../shared/i18n/i18n';
import { botTypeInfo, type Instance, instanceName } from '../../shared/miner-types';
import { ClaimSettingsForm } from './components/claim-settings';
import { DropsResults } from './components/drops-results';
import { GamesResults } from './components/games-results';
import { InstanceTitle } from './components/instance-title';
import { KickGames } from './components/kick-games';
import { PointsResults } from './components/points-results';
import { PointsSettingsForm } from './components/points-settings';
import { StoresSetting } from './components/stores-setting';

@Component({
  selector: 'app-instance-detail',
  imports: [
    BotSlot,
    Button,
    ClaimSettingsForm,
    Console,
    ErrorView,
    DropsResults,
    GamesResults,
    Icon,
    InstanceActions,
    InstanceNotices,
    InstanceSetup,
    InstanceTitle,
    InstanceUsage,
    KickGames,
    LoadingView,
    PointsResults,
    PointsSettingsForm,
    RouterLink,
    StatusBadge,
    StoresSetting,
    UptimeTimer,
  ],
  templateUrl: './instance-detail.component.html',
})
export class InstanceDetailComponent {
  protected readonly list = inject(InstanceList);
  protected readonly clipboard = inject(ClipboardService);
  private readonly auth = inject(AuthService);
  protected readonly seesAllBots = computed(() => this.auth.can('access_all_bots'));
  readonly id = input.required<string>();

  protected readonly instance = computed(() =>
    this.list.instances().find((instance) => instance.id === this.id()),
  );
  /** Set for the bots of others, which admins open from the admin area. */
  protected readonly owner = computed(() => {
    const instance = this.instance();
    return instance && !this.list.isOwn(instance) ? this.list.ownerName(instance) : null;
  });
  protected readonly isRunning = computed(() => this.instance()?.status === 'running');
  protected readonly consoleTail = 2_000;
  protected readonly t = t;
  protected readonly info = computed(() => botTypeInfo(this.instance()?.miner_type ?? ''));
  protected readonly isClaimer = computed(() => this.info().page === '/games-claimer');
  protected readonly hasSettings = computed(() => {
    const instance = this.instance();
    return !!instance?.points_settings || !!instance?.claim_settings || !!this.info().hasKickGames;
  });
  protected readonly loot = injectFreeGames(computed(() => (this.isClaimer() ? [this.id()] : [])));
  protected readonly name = computed(() => {
    const instance = this.instance();
    return instance && instanceName(instance);
  });
  protected readonly mood = computed(() => {
    const instance = this.instance();
    return instance ? moodOf(instance) : 'asleep';
  });
  protected readonly facts = computed(() => {
    const instance = this.instance();
    if (!instance) return [];
    const time = (iso: string | null) => (iso ? formatDateTime(iso) : t().common.never);
    return [
      { label: t().bot.created, value: time(instance.created_at) },
      { label: t().bot.lastStarted, value: time(instance.last_started_at) },
      { label: t().bot.lastStopped, value: time(instance.last_stopped_at) },
    ];
  });

  constructor() {
    const router = inject(Router);
    let page: string | undefined;
    // Leave when the bot was deleted, here or somewhere else.
    effect(() => {
      const instance = this.instance();
      if (instance) page = this.overview(instance);
      else if (page) router.navigateByUrl(page);
    });
  }

  /** The page that lists the bot. */
  protected overview(instance: Instance): string {
    return this.list.isOwn(instance) ? botTypeInfo(instance.miner_type).page : '/admin/bots';
  }
}
