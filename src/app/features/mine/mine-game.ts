import { computed, DestroyRef, inject, Service, signal } from '@angular/core';
import { type Mine, MineService } from '../../shared/mine.service';

const TICK_MS = 100;
const REPORT_MS = 3_000;
const LOOK_MS = 30_000;
/** As in the API. */
const CRITICAL = 10;
const MAX_HITS = 1_000;
const DROP_SHOWN_S = 12;

export interface Hit {
  gold: number;
  isCritical: boolean;
}

/**
 * The mine between two answers of the server: hits count at once and are reported together, and the
 * helpers go on working. The server has the last word.
 */
@Service({ autoProvided: false })
export class MineGame {
  private readonly api = inject(MineService);
  readonly state = signal<Mine | undefined>(undefined);
  readonly error = signal('');
  private readonly running = signal(0);
  readonly isBusy = computed(() => this.running() > 0);
  private readonly now = signal(performance.now());
  private answeredAt = 0;
  private triedAt = 0;
  private readonly hits = signal(0);
  /** One call after the other, so that an older answer never replaces a newer one. */
  private queue: Promise<unknown> = Promise.resolve();
  private isReporting = false;

  /** Seconds since the latest answer. */
  private readonly age = computed(() => Math.max(0, this.now() - this.answeredAt) / 1000);
  private readonly work = computed(() => {
    const mine = this.state();
    if (!mine) return 0;
    let work = mine.per_second * this.age();
    for (let hit = 1; hit <= this.hits(); hit++) work += this.goldOf(mine, hit);
    return work;
  });
  readonly gold = computed(() => (this.state()?.gold ?? 0) + this.work());
  /** From 0 to 1. The server opens the chest. */
  readonly progress = computed(() => {
    const mine = this.state();
    return mine ? Math.min(1, (mine.progress + this.work()) / mine.hardness) : 0;
  });
  readonly combo = computed(() => {
    const mine = this.state();
    return mine ? (mine.combo_hits + this.hits()) % mine.combo : 0;
  });
  readonly hasDrop = computed(() => {
    const wait = (this.state()?.drop_in_seconds ?? Infinity) - this.age();
    return wait <= 0 && wait > -DROP_SHOWN_S;
  });

  constructor() {
    const timer = setInterval(() => this.tick(), TICK_MS);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      if (this.hits() > 0) this.report();
    });
    this.report();
  }

  hit(): Hit | null {
    const mine = this.state();
    if (!mine || this.hits() >= MAX_HITS) return null;
    this.hits.update((hits) => hits + 1);
    const gold = this.goldOf(mine, this.hits());
    return { gold, isCritical: gold > mine.hit_power };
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
    this.triedAt = performance.now();
    this.send()
      .then(
        () => this.error.set(''),
        (error: Error) => this.error.set(error.message),
      )
      .finally(() => (this.isReporting = false));
  }

  private tick(): void {
    if (document.visibilityState !== 'visible') return;
    this.now.set(performance.now());
    const waited = this.now() - this.triedAt;
    const isFull = this.progress() >= 1 && !this.error();
    if (waited > LOOK_MS || (waited > REPORT_MS && (this.hits() > 0 || this.error())) || isFull) {
      this.report();
    }
  }

  private goldOf(mine: Mine, hit: number): number {
    const isCritical = (mine.combo_hits + hit) % mine.combo === 0;
    return mine.hit_power * (isCritical ? CRITICAL : 1);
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
      this.answeredAt = performance.now();
      this.now.set(this.answeredAt);
      this.state.set(mine);
    });
    this.queue = result.catch(() => undefined);
    return result;
  }
}
