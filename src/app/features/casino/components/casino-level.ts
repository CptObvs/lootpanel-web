import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { Casino } from '../../../shared/casino.service';
import { Sprite } from '../../../shared/components/sprite';
import { burst, canAnimate, flyTo } from '../../../shared/effects';
import { t } from '../../../shared/i18n/i18n';
import { formatNumber } from '../../../shared/numbers';
import { playSound } from '../sounds';

/** A star for each of these, up to the most. */
const XP_PER_STAR = 8;
const MAX_STARS = 7;
const STAR_EVERY_MS = 90;
/** How long the first star flies, see effects.ts. The bar waits for it. */
const FLIGHT_MS = 800;
/** As in casino.css. */
const FILL_MS = 600;
const GAINED_MS = 2_600;
const LEVEL_UP_MS = 2_600;
const LEVEL_UP_PIECES = 36;

/** The level with its bar, what the next round brings, and a party for each new level. */
@Component({
  selector: 'app-casino-level',
  imports: [Sprite],
  host: { class: 'casino-level flex h-9 items-center gap-3 border-b border-line px-4' },
  template: `
    @let now = shown();
    <span #badge class="tag shrink-0">{{ t().community.level(now.level.number) }}</span>
    <div
      class="xp-bar min-w-0 flex-1"
      role="progressbar"
      [class.xp-bar-hit]="gained() > 0"
      [attr.aria-label]="t().community.level(now.level.number)"
      [attr.aria-valuemin]="now.level.starts_at"
      [attr.aria-valuemax]="now.level.ends_at"
      [attr.aria-valuenow]="now.xp"
      [title]="formatNumber(now.xp) + ' / ' + formatNumber(now.level.ends_at) + ' XP'"
    >
      <i [style.width.%]="share()"></i>
    </div>
    <!-- Always as wide, so that the bar does not move. -->
    <p class="flex w-20 shrink-0 items-center justify-end gap-1.5 text-sm tabular-nums">
      @if (gained(); as xp) {
        <b class="xp-gained" role="status">+{{ formatNumber(xp) }} XP</b>
      } @else if (planned() > 0) {
        <span class="text-muted" [title]="t().casino.xpOfRound"
          ><span class="sr-only">{{ t().casino.xpOfRound }}</span> +{{
            formatNumber(planned())
          }}
          XP</span
        >
      }
      <span #star><app-sprite class="size-5" name="star" /></span>
    </p>
    @if (reached(); as level) {
      <p class="level-up" aria-hidden="true">
        <app-sprite class="size-10" name="star" />{{ t().community.level(level) }}
      </p>
    }
  `,
})
export class CasinoLevel {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  readonly experience = input.required<Casino['experience']>();
  /** What the next round would bring. */
  readonly planned = input.required<number>();
  /** What the bar shows. It follows once the stars have arrived. */
  protected readonly shown = signal<Pick<Casino['experience'], 'xp' | 'level'>>({
    xp: 0,
    level: { number: 1, starts_at: 0, ends_at: 100 },
  });
  protected readonly gained = signal(0);
  protected readonly reached = signal(0);
  protected readonly share = computed(() => {
    const { xp, level } = this.shown();
    return Math.min(1, (xp - level.starts_at) / (level.ends_at - level.starts_at)) * 100;
  });
  private readonly badge = viewChild.required<ElementRef<HTMLElement>>('badge');
  private readonly star = viewChild.required<ElementRef<HTMLElement>>('star');
  private readonly timers = new Set<number>();
  private isFirst = true;
  private arrivesAt = 0;
  /** What the server has told last, which the bar may not show yet. */
  private latest = 0;

  constructor() {
    effect(() => {
      const next = this.experience();
      untracked(() => this.follow(next));
    });
    inject(DestroyRef).onDestroy(() => this.timers.forEach(clearTimeout));
  }

  /** The stars of a round. The answer of the server, which moves the bar, comes while they fly. */
  collect(xp: number, from: Element): void {
    const star = this.star().nativeElement;
    if (xp <= 0 || !canAnimate(star)) return;
    const stars = Math.min(MAX_STARS, Math.ceil(xp / XP_PER_STAR));
    this.arrivesAt = Date.now() + FLIGHT_MS;
    for (let index = 0; index < stars; index++) {
      this.later(index * STAR_EVERY_MS, () => flyTo('star', from, star));
    }
  }

  private follow(next: Casino['experience']): void {
    const isSame = next.xp === this.latest;
    this.latest = next.xp;
    if (this.isFirst) {
      this.isFirst = false;
      this.shown.set(next);
      return;
    }
    if (isSame) return;
    this.later(Math.max(0, this.arrivesAt - Date.now()), () => this.fill(next));
  }

  private fill(next: Casino['experience']): void {
    const { xp, level } = this.shown();
    if (next.xp <= xp) {
      this.shown.set(next);
      return;
    }
    const gained = next.xp - xp;
    this.gained.set(gained);
    this.later(GAINED_MS, () => this.gained.update((now) => (now === gained ? 0 : now)));
    playSound('xp');
    if (next.level.number === level.number) {
      this.shown.set(next);
      return;
    }
    // The old level fills up before the new one starts.
    this.shown.set({ xp: level.ends_at, level });
    this.later(FILL_MS, () => {
      this.shown.set(next);
      this.reached.set(next.level.number);
      burst(this.badge().nativeElement, LEVEL_UP_PIECES);
      playSound('levelUp');
      this.later(LEVEL_UP_MS, () => this.reached.set(0));
    });
  }

  private later(delay: number, action: () => void): void {
    const timer = window.setTimeout(() => {
      this.timers.delete(timer);
      action();
    }, delay);
    this.timers.add(timer);
  }
}
