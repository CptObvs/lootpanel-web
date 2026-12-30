import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { isActive, isBroken, needsAttention } from '../../shared/attention';
import { DropsSummary } from '../../shared/components/drops-summary';
import { GameList } from '../../shared/components/game-list';
import { GamesSummary } from '../../shared/components/games-summary';
import { PointsSummary } from '../../shared/components/points-summary';
import { ErrorView } from '../../shared/components/error-view';
import { isLive } from '../../shared/components/bot-slot';
import { Button } from '../../shared/components/button';
import { Icon } from '../../shared/components/icon';
import { InstanceActions } from '../../shared/components/instance-actions';
import { InstanceNotices } from '../../shared/components/instance-notices';
import { InstanceSetup } from '../../shared/components/instance-setup';
import { InstanceUsage } from '../../shared/components/instance-usage';
import { LoadingView } from '../../shared/components/loading-view';
import { BotPicture } from '../../shared/components/bot-picture';
import { StatusBadge } from '../../shared/components/status-badge';
import { SteamSummary } from '../../shared/components/steam-summary';
import { TimeLeft } from '../../shared/components/time-left';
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
import { KickSettingsForm } from './components/kick-settings';
import { PointsResults } from './components/points-results';
import { PointsSettingsForm } from './components/points-settings';
import { SteamGames } from './components/steam-games';
import { SteamSettingsForm } from './components/steam-settings';
import { usesBrowser } from '../../shared/stores';
import { StoresSetting } from './components/stores-setting';

@Component({
  selector: 'app-instance-detail',
  imports: [
    NgTemplateOutlet,
    Button,
    ClaimSettingsForm,
    Console,
    ErrorView,
    DropsResults,
    DropsSummary,
    GamesResults,
    GamesSummary,
    Icon,
    InstanceActions,
    InstanceNotices,
    InstanceSetup,
    InstanceTitle,
    InstanceUsage,
    KickGames,
    KickSettingsForm,
    GameList,
    LoadingView,
    PointsResults,
    PointsSettingsForm,
    PointsSummary,
    RouterLink,
    BotPicture,
    StatusBadge,
    SteamGames,
    SteamSettingsForm,
    SteamSummary,
    StoresSetting,
    TimeLeft,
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
  protected readonly shown = computed(() => [this.instance()].filter((instance) => !!instance));
  /** Set for the bots of others, which admins open from the admin area. */
  protected readonly owner = computed(() => {
    const instance = this.instance();
    return instance && !this.list.isOwn(instance) ? this.list.ownerName(instance) : null;
  });
  protected readonly isRunning = computed(() => this.instance()?.status === 'running');
  /** For example "JustArchiNET/ArchiSteamFarm". */
  protected readonly projectName = (homepage: string) => new URL(homepage).pathname.slice(1);
  protected readonly consoleTail = 2_000;
  protected readonly t = t;
  protected readonly info = computed(() => botTypeInfo(this.instance()?.miner_type ?? ''));
  protected readonly hasSettings = computed(() => {
    const instance = this.instance();
    return (
      !!instance?.points_settings ||
      !!instance?.claim_settings ||
      !!instance?.steam_settings ||
      !!this.info().hasKickGames
    );
  });
  protected readonly loot = injectFreeGames(
    computed(() => (this.info().hasStoreLogins || this.info().hasSteamCards ? [this.id()] : [])),
  );
  /** The schedule is only for that. */
  protected readonly usesBrowser = computed(() => {
    const instance = this.instance();
    return !!instance?.stores.some((store) => usesBrowser(instance, store));
  });
  protected readonly name = computed(() => {
    const instance = this.instance();
    return instance && instanceName(instance);
  });
  protected readonly active = computed(() => {
    const instance = this.instance();
    return !!instance && isActive(instance);
  });
  /** A login is too large to stay in view. */
  protected readonly blocked = computed(() => {
    const instance = this.instance();
    return !!instance && needsAttention(instance);
  });
  protected readonly live = computed(() => {
    const instance = this.instance();
    return !!instance && isLive(instance);
  });
  protected readonly facts = computed(() => {
    const instance = this.instance();
    if (!instance) return [];
    return [
      { label: t().bot.created, time: instance.created_at },
      { label: t().bot.lastStarted, time: instance.last_started_at },
      { label: t().bot.lastStopped, time: instance.last_stopped_at },
    ].flatMap(({ label, time }) => (time ? { label, value: formatDateTime(time) } : []));
  });

  private readonly route = inject(ActivatedRoute);
  private readonly fragment = toSignal(this.route.fragment);
  /** A games claimer mostly finds nothing new, so only its output shows that it works. */
  private readonly opensConsole = computed(() => {
    const instance = this.instance();
    return !!instance && (isBroken(instance) || (!!this.info().hasStoreLogins && this.isRunning()));
  });
  /** Opens when there is a reason, but only the user closes it. */
  protected readonly showsConsole = linkedSignal<boolean, boolean>({
    source: this.opensConsole,
    computation: (opens, previous) => opens || (previous?.value ?? false),
  });
  private readonly consoleBox = viewChild<ElementRef<HTMLElement>>('consoleBox');

  private readonly settingsBox = viewChild<ElementRef<HTMLElement>>('settingsBox');

  constructor() {
    const router = inject(Router);
    // Also when the user has closed it before.
    effect(() => {
      if (this.fragment() === 'console') this.showsConsole.set(true);
    });
    afterRenderEffect(() => {
      const box = this.consoleBox()?.nativeElement;
      if (this.fragment() !== 'console' || !box) return;
      box.scrollIntoView();
      // So that the same link works again.
      router.navigate([], { relativeTo: this.route, replaceUrl: true });
    });

    let page: string | undefined;
    // Leave when the bot was deleted, here or somewhere else.
    effect(() => {
      const instance = this.instance();
      if (instance) page = this.overview(instance);
      else if (page) router.navigateByUrl(page);
    });
  }

  /** On small screens they are below the results. */
  protected showSettings(): void {
    this.settingsBox()?.nativeElement.scrollIntoView();
  }

  /** The page that lists the bot. */
  protected overview(instance: Instance): string {
    return this.list.isOwn(instance) ? '/bots' : '/admin/bots';
  }
}
