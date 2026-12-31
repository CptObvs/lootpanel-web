import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  afterNextRender,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Sprite } from '../../../shared/components/sprite';
import { burst, canAnimate, floatText, flyTo, shoot } from '../../../shared/effects';
import { t } from '../../../shared/i18n/i18n';
import { trackLoading } from '../../../shared/loading';
import type { Mine, MineHelperName } from '../../../shared/mine.service';
import { formatNumber, formatShort } from '../../../shared/numbers';
import { ToastService } from '../../../shared/toast.service';
import { MineGame } from '../mine-game';
import { figures, layerOf, MOVES, PLACES } from '../mine-look';

const OPEN_MS = 450;
/** How often each kind of helper shows what it has found. */
const HELPERS_MS = 2_100;
/** The kinds work one after the other. */
const KINDS = Object.keys(PLACES) as MineHelperName[];
const BEAT_MS = HELPERS_MS / KINDS.length;

/** The mine with the chest to open. What it shows only happens when the game says so. */
@Component({
  selector: 'app-mine-scene',
  imports: [Sprite],
  host: { class: 'block', '[style.--tint]': 'layer().tint' },
  template: `
    <div class="screen">
      <div class="stage" aria-hidden="true">
        <div #wall class="mine-wall"></div>
      </div>
      <!-- The chest is the button for the keyboard, a pointer may hit anywhere. -->
      <div
        #scene
        class="relative h-80 cursor-pointer touch-manipulation overflow-hidden select-none sm:h-96"
        (pointerdown)="hit($event)"
      >
        <div class="absolute inset-x-4 top-3 flex items-start justify-between gap-3">
          <div>
            <p
              class="flex items-center gap-2 text-4xl leading-none font-extrabold tabular-nums"
              [title]="t().mine.goldHint"
            >
              <app-sprite class="size-9" name="nugget" />
              {{ formatShort(game.gold()) }}
            </p>
            <p class="mt-1 text-xs text-muted">
              {{ t().mine.perSecond(formatShort(mine().per_second)) }}
            </p>
          </div>
          <div class="text-right" [title]="t().mine.coinsHint(mine().coins_per_hour)">
            <p
              #purse
              class="flex items-center justify-end gap-1.5 text-xl leading-none font-extrabold tabular-nums"
            >
              <app-sprite class="size-6" name="coin" />
              {{ formatNumber(mine().coins) }}
            </p>
            <p class="mt-1 text-xs text-muted">
              {{ t().mine.coinsPerHour(mine().coins_per_hour) }}
            </p>
          </div>
        </div>

        <div class="pointer-events-none" aria-hidden="true">
          @for (helper of mine().helpers; track helper.helper) {
            @for (figure of figures(helper.count); track figure) {
              <span
                class="mine-helper"
                [attr.data-helper]="helper.helper"
                [style.left.%]="places[helper.helper].left"
                [style.bottom.%]="places[helper.helper].bottom"
                [style.--figure]="figure"
              >
                <app-sprite class="block animate-bob" [name]="helper.helper" />
              </span>
            }
          }
        </div>

        <button
          #box
          type="button"
          class="mine-chest"
          [attr.aria-label]="t().mine.hit"
          (click)="$event.detail === 0 && hit()"
          (keydown.enter)="ignoreRepeat($event)"
        >
          <span class="block" [style.filter]="'hue-rotate(' + layer().chest + 'deg)'">
            <app-sprite
              class="size-full"
              [name]="isOpen() ? 'openChest' : chest()?.vault ? 'vault' : 'chest'"
            />
          </span>
          <span #tool class="mine-tool"><app-sprite class="size-full" [name]="mine().tool" /></span>
        </button>

        @if (isUntouched()) {
          <p class="mine-hint" aria-hidden="true">{{ t().mine.start }}</p>
        }
        @if (game.hasDrop() && !isCatching()) {
          <button
            type="button"
            class="mine-drop"
            [attr.aria-label]="t().mine.catch"
            (pointerdown)="$event.stopPropagation()"
            (click)="grab()"
          >
            <app-sprite class="size-full" name="parachute" />
          </button>
        }
      </div>
    </div>
    <div class="bg-surface p-4">
      <div class="flex items-baseline justify-between gap-3 text-xs">
        <span class="font-semibold">{{ name() }}</span>
        <span class="ml-auto text-muted tabular-nums"
          >{{ formatShort(game.progress() * (chest()?.hardness ?? 0)) }} /
          {{ formatShort(chest()?.hardness ?? 0) }}</span
        >
        <span
          class="flex gap-0.5"
          [title]="t().mine.combo(mine().combo, mine().critical)"
          aria-hidden="true"
        >
          @for (pip of pips(); track $index) {
            <i class="h-2 w-1" [class]="pip ? 'bg-accent' : 'bg-line'"></i>
          }
        </span>
      </div>
      <div
        class="progress mt-1.5 h-3 rounded-sm"
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="100"
        [attr.aria-label]="name()"
        [attr.aria-valuenow]="percent()"
      >
        <div class="rounded-sm bg-accent" [style.width.%]="game.progress() * 100"></div>
      </div>
    </div>
    <p class="sr-only" role="status">{{ news() }}</p>
  `,
})
export class MineScene {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly formatShort = formatShort;
  protected readonly figures = figures;
  protected readonly places = PLACES;
  protected readonly game = inject(MineGame);
  private readonly toast = inject(ToastService);
  private readonly injector = inject(Injector);
  readonly mine = input.required<Mine>();

  private readonly scene = viewChild.required<ElementRef<HTMLElement>>('scene');
  private readonly wall = viewChild.required<ElementRef<HTMLElement>>('wall');
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  private readonly tool = viewChild.required<ElementRef<HTMLElement>>('tool');
  private readonly purse = viewChild.required<ElementRef<HTMLElement>>('purse');

  protected readonly chest = this.game.chest;
  protected readonly layer = computed(() => layerOf(this.game.depth()));
  protected readonly name = computed(() =>
    this.chest()?.vault ? t().mine.vault(this.game.depth()) : t().mine.chest(this.game.depth()),
  );
  protected readonly percent = computed(() => Math.floor(this.game.progress() * 100));
  protected readonly pips = computed(() =>
    Array.from({ length: this.mine().combo }, (_, pip) => pip < this.game.combo()),
  );
  protected readonly isUntouched = computed(
    () => this.game.gold() === 0 && this.game.depth() === 1 && this.mine().stars_earned === 0,
  );
  protected readonly isOpen = signal(false);
  protected readonly isCatching = signal(false);
  protected readonly news = signal('');
  private last: Mine | undefined;
  private lastDepth: number | undefined;
  private closing = 0;
  private beat = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.closing));
    effect(() => {
      const mine = this.mine();
      untracked(() => this.compare(mine));
    });
    effect(() => {
      const depth = this.game.depth();
      untracked(() => {
        // A step at a time. More happen at once after a break or in a new mine.
        if (depth - 1 === this.lastDepth) this.open(this.lastDepth);
        this.lastDepth = depth;
      });
    });
    effect((onCleanup) => {
      const timer = setInterval(() => this.showWork(), BEAT_MS);
      onCleanup(() => clearInterval(timer));
    });
  }

  protected hit(event?: PointerEvent): void {
    if (event && event.button !== 0) return;
    const hit = this.game.hit();
    if (!hit) return;
    const chest = this.box().nativeElement;
    const { left, top, width, height } = chest.getBoundingClientRect();
    const x = event?.clientX ?? left + width / 2;
    const y = event?.clientY ?? top + height / 3;
    floatText(`+${formatShort(hit.gold)}`, x, y, hit.isCritical);
    if (!canAnimate(chest)) return;
    const squash = hit.isCritical ? 'scale(1.18, 0.8)' : 'scale(1.06, 0.94)';
    chest.animate([{ transform: squash }, { transform: 'none' }], {
      duration: 140,
      easing: 'steps(4)',
    });
    this.tool().nativeElement.animate(
      [{ transform: 'rotate(-55deg)' }, { transform: 'rotate(18deg)', offset: 0.4 }, {}],
      { duration: 180, easing: 'steps(5)' },
    );
    if (hit.isCritical) burst(chest);
  }

  /** Holding the key down would hit on its own. */
  protected ignoreRepeat(event: Event): void {
    if ((event as KeyboardEvent).repeat) event.preventDefault();
  }

  protected grab(): void {
    let before = 0;
    const action = this.game.act((api) => {
      before = this.game.state()!.gold;
      return api.catchDrop();
    });
    trackLoading(this.isCatching, action).then(() => {
      const { left, top, width } = this.scene().nativeElement.getBoundingClientRect();
      const gold = formatShort(Math.max(0, this.game.state()!.gold - before));
      floatText(`+${gold}`, left + width / 2, top + 90, true);
      this.news.set(t().mine.caught(gold));
    }, this.toast.showError);
  }

  /** Celebrates what has changed since the last answer. */
  private compare(mine: Mine): void {
    const last = this.last;
    this.last = mine;
    // Whatever has happened while the user was away has its own message.
    if (!last || mine.away) return;
    for (const { reward, chest } of mine.rewards) {
      if (chest > last.record && chest <= mine.record) {
        this.toast.show(t().mine.found(t().mine.rewardNames[reward]), 'success');
      }
    }
    if (mine.coins > last.coins)
      flyTo('coin', this.box().nativeElement, this.purse().nativeElement);
  }

  private open(chest: number): void {
    this.news.set(t().mine.opened(chest));
    const element = this.box().nativeElement;
    if (!canAnimate(element)) return;
    this.isOpen.set(true);
    burst(element);
    clearTimeout(this.closing);
    this.closing = window.setTimeout(() => {
      this.isOpen.set(false);
      afterNextRender(() => this.dropChest(), { injector: this.injector });
    }, OPEN_MS);
  }

  /** The mine goes down, and the next chest lands. */
  private dropChest(): void {
    this.wall().nativeElement.animate(
      [{ transform: 'translateY(0)' }, { transform: 'translateY(-64px)' }],
      { duration: 400, easing: 'steps(8)' },
    );
    this.box().nativeElement.animate(
      [
        { transform: 'translateY(-220%)' },
        { transform: 'none', offset: 0.6 },
        { transform: 'scale(1.12, 0.85)', offset: 0.75 },
        { transform: 'none' },
      ],
      { duration: 400, easing: 'steps(10)' },
    );
  }

  /** The next kind of helper works on the chest. */
  private showWork(): void {
    if (document.visibilityState !== 'visible') return;
    const kind = KINDS[this.beat++ % KINDS.length];
    const gold = this.mine().helpers.find(({ helper }) => helper === kind)?.per_second ?? 0;
    const chest = this.box().nativeElement;
    if (gold === 0 || !canAnimate(chest)) return;
    const target = chest.getBoundingClientRect();
    const helpers = this.scene().nativeElement.querySelectorAll<HTMLElement>(
      `[data-helper="${kind}"]`,
    );
    helpers.forEach((helper, index) => {
      const { left, top, width, height } = helper.getBoundingClientRect();
      const x = target.left + target.width / 2 - left - width / 2;
      const y = target.top + target.height / 2 - top - height / 2;
      const delay = index * 90;
      const move = MOVES[kind];
      helper.firstElementChild!.animate(move.steps(x, y), {
        duration: 620,
        delay,
        easing: 'steps(12)',
      });
      if (move.shoots) shoot(helper, chest, move.shoots, delay + 180);
      if (index > 0) return;
      floatText(
        `+${formatShort((gold * HELPERS_MS) / 1000)}`,
        left + width / 2,
        top + height,
        false,
      );
    });
    // The tool of the user must not stop, so only the picture of the chest shakes.
    chest.firstElementChild!.animate(
      [
        { transform: 'none' },
        { transform: `translateX(${PLACES[kind].left < 50 ? 4 : -4}px)` },
        {},
      ],
      { duration: 160, delay: 260, easing: 'steps(3)' },
    );
  }
}
