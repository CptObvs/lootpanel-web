import {
  afterRenderEffect,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { formatDateTime } from '../../shared/dates';
import { isActive, needsAttention } from '../../shared/attention';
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
import { LoadingView } from '../../shared/components/loading-view';
import { BotPicture } from '../../shared/components/bot-picture';
import { StatusBadge } from '../../shared/components/status-badge';
import { SteamSummary } from '../../shared/components/steam-summary';
import { TimeLeft } from '../../shared/components/time-left';
import { UptimeTimer } from '../../shared/components/uptime-timer';
import { injectFreeGames } from '../../shared/results';
import { InstanceList } from '../../shared/instance-list';
import { PROJECT_URL } from '../../shared/app-name';
import { t } from '../../shared/i18n/i18n';
import { botTypeInfo, type Instance, instanceName } from '../../shared/miner-types';
import { BotConsole } from './components/bot-console';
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
import { StoresSetting } from './components/stores-setting';
import { TwitchNow } from './components/twitch-now';

@Component({
  selector: 'app-instance-detail',
  imports: [
    BotConsole,
    Button,
    ClaimSettingsForm,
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
    TwitchNow,
    UptimeTimer,
  ],
  templateUrl: './instance-detail.component.html',
})
export class InstanceDetailComponent {
  protected readonly list = inject(InstanceList);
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
  protected readonly t = t;
  protected readonly formatDateTime = formatDateTime;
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
  protected readonly ownMiner = PROJECT_URL;
  /** For example "JustArchiNET/ArchiSteamFarm". */
  protected readonly projectName = (homepage: string) => new URL(homepage).pathname.slice(1);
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
  private readonly settingsBox = viewChild<ElementRef<HTMLElement>>('settingsBox');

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

  /** On small screens they are below the results. */
  protected showSettings(): void {
    this.settingsBox()?.nativeElement.scrollIntoView();
  }

  /** The page that lists the bot. */
  protected overview(instance: Instance): string {
    return this.list.isOwn(instance) ? '/bots' : '/admin/bots';
  }
}
