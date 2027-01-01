import { computed, DestroyRef, inject, Service, signal } from '@angular/core';
import { isOffline, reconnected } from '../../api/connection';
import { GAME_KEY } from '../../api/session';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/auth/auth.service';
import { InstancesService, type ShaftDug } from '../../shared/instances.service';
import { type Mine, MineService } from '../../shared/mine.service';
import { PERK_AMOUNTS } from './mine-look';

const TICK_MS = 100;
const REPORT_MS = 3_000;
const LOOK_MS = 30_000;
const MAX_HITS = 10_000;
const DROP_SHOWN_S = 12;
const MAX_NEWS = 3;

/** The game as it was the last time, to go on without a connection. */
interface Saved {
  user: string;
  mine: Mine;
  answeredAt: number;
  hits: number;
}

export interface Hit {
  gold: number;
  isCritical: boolean;
}

/**
 * The mine between two answers of the server: hits count at once and are reported together, and the
 * helpers go on working, also without a connection. The server has the last word.
 */
@Service({ autoProvided: false })
export class MineGame {
  private readonly api = inject(MineService);
  private readonly user = inject(AuthService).currentUser()?.id ?? '';
  readonly state = signal<Mine | undefined>(undefined);
  readonly error = signal('');
  /** The game goes on, but nothing can be bought. */
  readonly isOffline = isOffline;
  private readonly running = signal(0);
  readonly isBusy = computed(() => this.running() > 0);
  private readonly now = signal(Date.now());
  /** Of the wall clock, because it also counts while the app is closed. */
  private answeredAt = 0;
  private triedAt = 0;
  private readonly hits = signal(0);
  /** What others have just dug in the shared shaft, the latest first. */
  readonly news = signal<ShaftDug[]>([]);
  /** One call after the other, so that an older answer never replaces a newer one. */
  private queue: Promise<unknown> = Promise.resolve();
  private isReporting = false;

  /** Seconds since the latest answer. */
  private readonly age = computed(() => Math.max(0, this.now() - this.answeredAt) / 1000);
  /** What helpers and hits have done since then, one thing after the other. */
  private readonly dug = computed(() => {
    const mine = this.state();
    if (!mine) return { gold: 0, damage: 0, opened: 0 };
    const night = mine.perks.find(({ perk }) => perk === 'night')?.level ?? 0;
    const steamed = Math.min(this.hits(), mine.steam.hits);
    const worked = Math.min(this.age(), PERK_AMOUNTS.night(night) * 3600);
    const hits = this.hits();
    const criticals = Math.floor((mine.combo_hits + hits) / mine.combo);
    const work =
      mine.per_second * worked +
      (hits + criticals * (mine.critical - 1)) * mine.hit_power +
      steamed * mine.steam.gold;
    let gold = mine.gold + work;
    let damage = mine.progress + work;
    let opened = 0;
    while (opened < mine.targets.length - 1 && damage >= mine.targets[opened].hardness) {
      damage -= mine.targets[opened].hardness;
      gold += mine.targets[opened].gold;
      opened++;
    }
    return { gold, damage, opened };
  });
  readonly gold = computed(() => this.dug().gold);
  readonly depth = computed(() => (this.state()?.depth ?? 1) + this.dug().opened);
  readonly target = computed(() => this.state()?.targets[this.dug().opened]);
  /** Of the current thing, from 0 to 1. */
  readonly progress = computed(() =>
    Math.min(1, this.dug().damage / (this.target()?.hardness ?? Infinity)),
  );
  readonly combo = computed(() => {
    const mine = this.state();
    return mine ? (mine.combo_hits + this.hits()) % mine.combo : 0;
  });
  readonly hasDrop = computed(() => {
    if (isOffline()) return false;
    const wait = (this.state()?.drop_in_seconds ?? Infinity) - this.age();
    return wait <= 0 && wait > -DROP_SHOWN_S;
  });

  /** How many more hits the helpers join in. */
  readonly steam = computed(() => Math.max(0, (this.state()?.steam.hits ?? 0) - this.hits()));
  /** Seconds until there is full steam again. */
  readonly steamIn = computed(() =>
    Math.max(0, Math.ceil((this.state()?.steam.in_seconds ?? 0) - this.age())),
  );

  constructor() {
    this.restore();
    inject(InstancesService)
      .events$.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event.type === 'shaft') this.follow(event.shaft);
      });
    const timer = setInterval(() => this.tick(), TICK_MS);
    // Phones close apps without a warning.
    const save = () => this.save();
    const reconnect = reconnected.subscribe(() => this.report());
    addEventListener('pagehide', save);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      removeEventListener('pagehide', save);
      reconnect.unsubscribe();
      this.save();
      if (this.hits() > 0) this.report();
    });
    this.report();
  }

  hit(): Hit | null {
    const mine = this.state();
    if (!mine || this.hits() >= MAX_HITS) return null;
    const steam = this.steam() > 0 ? mine.steam.gold : 0;
    this.hits.update((hits) => hits + 1);
    const isCritical = (mine.combo_hits + this.hits()) % mine.combo === 0;
    return { gold: mine.hit_power * (isCritical ? mine.critical : 1) + steam, isCritical };
  }

  /** Hits first, because they may have paid for it. */
  async act(action: (api: MineService) => Promise<Mine>): Promise<void> {
    this.running.update((count) => count + 1);
    try {
      if (this.hits() > 0) await this.send();
      await this.enqueue(() => action(this.api));
    } finally {
      this.running.update((count) => count - 1);
    }
  }

  report(): void {
    if (this.isReporting) return;
    this.isReporting = true;
    this.triedAt = Date.now();
    this.send()
      .then(
        () => this.error.set(''),
        (error: Error) => {
          this.error.set(isOffline() && this.state() ? '' : error.message);
        },
      )
      .finally(() => (this.isReporting = false));
  }

  /** Others dig in the same shaft, which shows at once. The next answer brings the rest. */
  private follow(dug: ShaftDug): void {
    if (dug.user_id === this.user) return;
    this.news.update((others) => [dug, ...others].slice(0, MAX_NEWS));
    this.state.update((mine) => {
      if (!mine) return mine;
      const { layer, metres, goal } = dug;
      const own = layer === mine.shared.layer ? mine.shared.own : 0;
      return { ...mine, shared: { ...mine.shared, layer, metres, goal, own } };
    });
  }

  private tick(): void {
    if (document.visibilityState !== 'visible') return;
    this.now.set(Date.now());
    if (isOffline()) return;
    const waited = this.now() - this.triedAt;
    const hasNews = this.hits() > 0 || this.dug().opened > 0 || !!this.error();
    if (waited > LOOK_MS || (waited > REPORT_MS && hasNews)) this.report();
  }

  private send(): Promise<void> {
    let sent = 0;
    return this.enqueue(
      () => {
        sent = this.hits();
        return this.api.dig(sent);
      },
      () => this.hits.update((hits) => hits - sent),
    );
  }

  private enqueue(call: () => Promise<Mine>, done = () => {}): Promise<void> {
    const result = this.queue.then(call).then((mine) => {
      done();
      this.answeredAt = Date.now();
      this.now.set(this.answeredAt);
      this.state.set(mine);
      this.save();
    });
    this.queue = result.catch(() => undefined);
    return result;
  }

  private save(): void {
    const mine = this.state();
    if (!mine) return;
    // Messages must not come twice.
    const quiet = { ...mine, away: null, shared: { ...mine.shared, finished: 0 } };
    const { user, answeredAt } = this;
    const saved: Saved = { user, mine: quiet, answeredAt, hits: this.hits() };
    localStorage.setItem(GAME_KEY, JSON.stringify(saved));
  }

  private restore(): void {
    const saved = JSON.parse(localStorage.getItem(GAME_KEY) ?? 'null') as Saved | null;
    // Another version may have saved something else.
    if (saved?.user !== this.user || !saved.mine.targets) return;
    this.answeredAt = saved.answeredAt;
    this.hits.set(saved.hits);
    this.state.set(saved.mine);
  }
}
