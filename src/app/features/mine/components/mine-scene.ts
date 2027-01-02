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
import { formatFactor } from '../../../shared/numbers';
import { Button } from '../../../shared/components/button';
import { Sprite } from '../../../shared/components/sprite';
import { burst, canAnimate, crumble, floatText, flyTo, shoot } from '../../../shared/effects';
import { t } from '../../../shared/i18n/i18n';
import { trackLoading } from '../../../shared/loading';
import type { Mine, MineHelper, MineHelperName, MineRelic } from '../../../shared/mine.service';
import { formatNumber, formatShort } from '../../../shared/numbers';
import type { SpriteName } from '../../../shared/sprites';
import { ToastService } from '../../../shared/toast.service';
import { MineGame } from '../mine-game';
import {
  figures,
  MOVES,
  nextGoal,
  rankColor,
  nameAt,
  nameOfWorld,
  PERK_AMOUNTS,
  placeInWorld,
  PLACES,
  rewardName,
  sceneOf,
  targetAt,
  WORLD_SIZE,
  worldAt,
} from '../mine-look';
import { MineGoalRow } from './mine-goal';

const OPEN_MS = 450;
const KINDS = Object.keys(PLACES) as MineHelperName[];
const BEAT_MS = 100;
/** How much faster the helpers are under full steam. */
const STEAM_TEMPO = 1.8;
/** As in mine.css. */
const BANNER_MS = 2_200;
const FOUND_MS = 3_600;
const BOSS_PIECES = 30;

/** Something big that has just happened. */
interface Banner {
  text: string;
  sprite: SpriteName;
}

const formatClock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** The mine with something to break. What it shows only happens when the game says so. */
@Component({
  selector: 'app-mine-scene',
  imports: [Button, MineGoalRow, Sprite],
  host: { class: 'block', '[style.--tint]': 'world().tint' },
  template: `
    <div class="screen">
      <div class="stage" aria-hidden="true">
        <img #wall class="mine-wall" alt="" [src]="sceneOf(world().index)" />
      </div>
      <!-- The thing to break is the button for the keyboard, a pointer may hit anywhere. -->
      <div
        #scene
        class="relative h-80 cursor-pointer touch-manipulation overflow-hidden select-none sm:h-96"
        (pointerdown)="press($event)"
        (pointermove)="follow($event)"
        (pointerup)="release()"
        (pointercancel)="release()"
        (pointerleave)="release()"
        (contextmenu)="release(); $event.preventDefault()"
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
          <div
            class="text-right"
            [title]="t().mine.coinsHint(mine().coins_per_hour, mine().coins_wait_hours)"
          >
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
            <!-- Keeps its place, so that the chests of the bosses have somewhere to fly to. -->
            <button
              #chests
              type="button"
              class="mine-chests"
              [class.invisible]="mine().chests === 0"
              [disabled]="game.isBusy() || game.isOffline()"
              [attr.aria-label]="t().mine.relics.open(mine().chests)"
              [title]="t().mine.relics.open(mine().chests)"
              (pointerdown)="$event.stopPropagation()"
              (click)="openChests()"
            >
              <app-sprite class="size-9" name="chest" />
              <span class="mine-count">{{ mine().chests }}</span>
            </button>
          </div>
        </div>

        <div class="pointer-events-none" [class.mine-steamed]="game.steam() > 0" aria-hidden="true">
          @for (helper of mine().helpers; track helper.helper) {
            @for (figure of figures(helper.count); track figure) {
              <span
                class="mine-helper"
                [attr.data-helper]="helper.helper"
                [style.left.%]="places[helper.helper].left"
                [style.bottom.%]="places[helper.helper].bottom"
                [style.--figure]="figure"
                [style.--rank]="rankColor(helper.rank)"
                [class.mine-ranked]="helper.rank > 0"
              >
                <span class="relative block">
                  @if (helper.helper === 'ufo') {
                    <i class="mine-beam"></i>
                  }
                  <app-sprite class="mine-idle relative block" [name]="helper.helper" />
                </span>
              </span>
            }
          }
        </div>

        <button
          #box
          type="button"
          class="mine-target"
          [class.mine-boss]="target()?.boss"
          [attr.aria-label]="t().mine.hit"
          (click)="$event.detail === 0 && hit()"
          (keydown.enter)="ignoreRepeat($event)"
        >
          <span
            class="block"
            [class.mine-broken]="isOpen() && picture().sprite !== 'openChest'"
            [style.filter]="'hue-rotate(' + (picture().hue ?? 0) + 'deg)'"
          >
            <app-sprite class="size-full" [name]="picture().sprite" />
          </span>
          <span #tool class="mine-tool"><app-sprite class="size-full" [name]="mine().tool" /></span>
        </button>

        @if (banner(); as banner) {
          <p class="mine-banner" aria-hidden="true">
            <app-sprite class="size-10" [name]="banner.sprite" />{{ banner.text }}
          </p>
        }
        @if (found().length > 0) {
          <ul class="mine-found" aria-hidden="true">
            @for (item of found(); track item.relic) {
              <li [style.--place]="$index">
                <app-sprite class="size-11 sm:size-14" [name]="item.relic" />+{{ item.levels }}
              </li>
            }
          </ul>
        }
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
            @if (mine().finds.left > 0) {
              <app-sprite class="absolute -right-1 -bottom-2 size-6" name="coin" />
            }
          </button>
        }
      </div>
    </div>
    <div class="bg-surface p-4">
      <div class="flex items-baseline justify-between gap-x-3 gap-y-1 text-xs max-sm:flex-wrap">
        <p class="flex min-w-0 flex-wrap gap-x-3 max-sm:w-full">
          <span class="font-semibold">{{ name() }}</span>
          <span class="text-muted">{{ t().mine.place(worldName(), game.depth()) }}</span>
        </p>
        <span class="whitespace-nowrap text-muted tabular-nums sm:ml-auto"
          >{{ formatShort(game.progress() * (target()?.hardness ?? 0)) }} /
          {{ formatShort(target()?.hardness ?? 0) }}</span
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
      <div class="mt-3 flex items-center gap-4">
        <!-- The way to the boss. -->
        <div class="flex min-w-0 flex-1 items-center gap-1" aria-hidden="true">
          @for (step of steps; track step) {
            <i
              class="h-2 max-w-6 flex-1"
              [class]="step < place() ? 'bg-accent' : step === place() ? 'bg-ink' : 'bg-line'"
            ></i>
          }
          <app-sprite class="ml-1 size-8 shrink-0" [name]="world().boss" />
        </div>
        @if (hasHelpers()) {
          <app-button
            [variant]="canSteam() ? 'primary' : 'secondary'"
            [disabled]="!canSteam()"
            [title]="t().mine.steamHint(mine().steam.most)"
            (click)="startSteam($event)"
          >
            <app-sprite class="size-5" name="ember" />
            @if (game.steam() > 0) {
              <span class="tabular-nums">{{ t().mine.steamLeft(game.steam()) }}</span>
            } @else if (game.steamIn() > 0) {
              <span class="tabular-nums">{{ formatClock(game.steamIn()) }}</span>
            } @else {
              {{ t().mine.steam }}
            }
          </app-button>
        }
      </div>
      @if (goal(); as goal) {
        <app-mine-goal class="mt-3 border-t border-line pt-3" [goal]="goal" />
      }
    </div>
    <p class="sr-only" role="status">{{ news() }}</p>
  `,
})
export class MineScene {
  protected readonly t = t;
  protected readonly formatClock = formatClock;
  protected readonly formatNumber = formatNumber;
  protected readonly formatShort = formatShort;
  protected readonly figures = figures;
  protected readonly places = PLACES;
  protected readonly rankColor = rankColor;
  protected readonly sceneOf = sceneOf;
  protected readonly game = inject(MineGame);
  private readonly toast = inject(ToastService);
  private readonly injector = inject(Injector);
  readonly mine = input.required<Mine>();

  private readonly scene = viewChild.required<ElementRef<HTMLElement>>('scene');
  private readonly wall = viewChild.required<ElementRef<HTMLElement>>('wall');
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  private readonly tool = viewChild.required<ElementRef<HTMLElement>>('tool');
  private readonly purse = viewChild.required<ElementRef<HTMLElement>>('purse');
  private readonly chests = viewChild.required<ElementRef<HTMLElement>>('chests');

  protected readonly target = this.game.target;
  protected readonly world = computed(() => worldAt(this.game.depth()));
  protected readonly worldName = computed(() => nameOfWorld(this.game.depth()));
  protected readonly name = computed(() => nameAt(this.game.depth()));
  /** While it breaks, still the old one. */
  protected readonly picture = computed<{ sprite: SpriteName; hue?: number }>(() => {
    const depth = this.game.depth() - (this.isOpen() ? 1 : 0);
    const target = targetAt(depth) ?? { sprite: worldAt(depth).boss };
    return this.isOpen() && target.sprite === 'chest' ? { ...target, sprite: 'openChest' } : target;
  });
  protected readonly steps = Array.from({ length: WORLD_SIZE - 1 }, (_, step) => step);
  protected readonly place = computed(() => placeInWorld(this.game.depth()));
  protected readonly hasHelpers = computed(() =>
    this.mine().helpers.some(({ count }) => count > 0),
  );
  protected readonly canSteam = computed(
    () =>
      this.game.steam() === 0 &&
      this.game.steamIn() === 0 &&
      !this.game.isOffline() &&
      !this.game.isBusy(),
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
  protected readonly goal = computed(() => nextGoal(this.mine().goals));
  protected readonly banner = signal<Banner | null>(null);
  /** What was in the chests, for a moment. */
  protected readonly found = signal<{ relic: MineRelic['relic']; levels: number }[]>([]);
  private last: Mine | undefined;
  private lastDepth: number | undefined;
  private closing = 0;
  /** When each kind works again. */
  private readonly due = new Map<MineHelperName, number>();
  /** The finger that stays down, and where. */
  private pressed: PointerEvent | null = null;
  private pressing = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.closing);
      this.release();
    });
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
      const timer = setInterval(() => this.keepWorking(), BEAT_MS);
      onCleanup(() => clearInterval(timer));
    });
  }

  /** With a skill, the hand goes on while the finger stays down. */
  protected press(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.hit(event);
    this.release();
    const level = this.mine().perks.find(({ perk }) => perk === 'steady')?.level ?? 0;
    if (level === 0) return;
    this.pressed = event;
    this.pressing = window.setInterval(
      () => {
        if (document.visibilityState === 'visible' && document.hasFocus()) this.hit(this.pressed!);
        else this.release();
      },
      1_000 / PERK_AMOUNTS.steady(level),
    );
  }

  protected follow(event: PointerEvent): void {
    if (this.pressed) this.pressed = event;
  }

  protected release(): void {
    clearInterval(this.pressing);
    this.pressed = null;
  }

  protected startSteam({ currentTarget }: Event): void {
    this.game
      .act((api) => api.startSteam())
      .then(() => burst(currentTarget as Element), this.toast.showError);
  }

  protected hit(event?: PointerEvent): void {
    const hit = this.game.hit();
    if (!hit) return;
    const box = this.box().nativeElement;
    const { left, top, width, height } = box.getBoundingClientRect();
    const x = event?.clientX ?? left + width / 2;
    const y = event?.clientY ?? top + height / 3;
    floatText(`+${formatShort(hit.gold)}`, x, y, hit.isCritical);
    if (!canAnimate(box)) return;
    const squash = hit.isCritical ? 'scale(1.18, 0.8)' : 'scale(1.06, 0.94)';
    box.animate([{ transform: squash }, { transform: 'none' }], {
      duration: 140,
      easing: 'steps(4)',
    });
    this.tool().nativeElement.animate(
      [{ transform: 'rotate(-55deg)' }, { transform: 'rotate(18deg)', offset: 0.4 }, {}],
      { duration: 180, easing: 'steps(5)' },
    );
    if (hit.isCritical) burst(box);
  }

  /** Holding the key down would hit on its own. */
  protected ignoreRepeat(event: Event): void {
    if ((event as KeyboardEvent).repeat) event.preventDefault();
  }

  protected grab(): void {
    this.release();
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

  protected openChests(): void {
    this.release();
    this.game.act((api) => api.openChests(true)).catch(this.toast.showError);
  }

  private tell(text: string, sprite: SpriteName): void {
    const banner = { text, sprite };
    // The same element would not start its animation again.
    this.banner.set(null);
    setTimeout(() => this.banner.set(banner));
    setTimeout(() => this.banner.update((now) => (now === banner ? null : now)), BANNER_MS);
  }

  private showFound(last: Mine, mine: Mine): void {
    const found = mine.relics
      .map(({ relic, level }, index) => ({ relic, levels: level - last.relics[index].level }))
      .filter(({ levels }) => levels > 0);
    if (found.length === 0) return;
    this.found.set(found);
    burst(this.chests().nativeElement, BOSS_PIECES);
    this.news.set(
      found
        .map(({ relic, levels }) => `${t().mine.relics.kinds[relic].name} +${levels}`)
        .join(', '),
    );
    setTimeout(() => this.found.update((now) => (now === found ? [] : now)), FOUND_MS);
  }

  /** Only the biggest thing, several banners at once would hide each other. */
  private showBiggest(last: Mine, mine: Mine): void {
    if (mine.stats.mines > last.stats.mines) {
      this.tell(t().mine.news.mine(formatFactor(mine.factors.mines)), 'star');
    } else if (mine.factors.team > last.factors.team) {
      this.tell(t().mine.news.team(formatFactor(mine.factors.team / last.factors.team)), 'heart');
    } else {
      const better = mine.helpers.find(({ rank }, index) => rank > last.helpers[index].rank);
      if (better) {
        const name = t().mine.names[better.helper];
        this.tell(t().mine.news.rank(name, better.rank), better.helper);
        return;
      }
      const faster = mine.helpers.find(
        ({ count, next_milestone }, index) =>
          count > last.helpers[index].count &&
          last.helpers[index].count > 0 &&
          next_milestone > last.helpers[index].next_milestone,
      );
      if (faster) this.tell(t().mine.news.twice(t().mine.names[faster.helper]), faster.helper);
    }
  }

  /** Celebrates what has changed since the last answer. */
  private compare(mine: Mine): void {
    const last = this.last;
    this.last = mine;
    // Whatever has happened while the user was away has its own message.
    if (!last || mine.away) return;
    for (const reward of mine.rewards) {
      if (reward.depth > last.record && reward.depth <= mine.record) {
        this.toast.show(t().mine.found(rewardName(reward)), 'success');
      }
    }
    const found = last.finds.left - mine.finds.left;
    if (found > 0) {
      const { left, top, width } = this.box().nativeElement.getBoundingClientRect();
      floatText(t().mine.coins(`+${found}`), left + width / 2, top, true);
    }
    this.showFound(last, mine);
    this.showBiggest(last, mine);
    if (mine.chests > last.chests)
      flyTo('chest', this.box().nativeElement, this.chests().nativeElement);
    if (mine.coins > last.coins)
      flyTo('coin', this.box().nativeElement, this.purse().nativeElement);
  }

  private open(depth: number): void {
    this.news.set(t().mine.opened(nameAt(depth)));
    const element = this.box().nativeElement;
    if (!canAnimate(element)) return;
    this.isOpen.set(true);
    const isBoss = placeInWorld(depth) === WORLD_SIZE - 1;
    burst(element, isBoss ? BOSS_PIECES : undefined);
    if (isBoss) {
      this.shake();
      this.tell(nameOfWorld(depth + 1), worldAt(depth + 1).boss);
    }
    clearTimeout(this.closing);
    this.closing = window.setTimeout(() => {
      this.isOpen.set(false);
      afterNextRender(() => this.dropNext(), { injector: this.injector });
    }, OPEN_MS);
  }

  /** The mine goes down, and the next thing lands. */
  private dropNext(): void {
    this.wall().nativeElement.animate([{ transform: 'translateY(64px)' }, {}], {
      duration: 400,
      easing: 'steps(8)',
    });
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

  /** Every kind works in its own rhythm. */
  private keepWorking(): void {
    if (document.visibilityState !== 'visible' || !canAnimate(this.box().nativeElement)) return;
    const now = performance.now();
    const tempo = this.game.steam() > 0 ? STEAM_TEMPO : 1;
    KINDS.forEach((kind, index) => {
      const helper = this.mine().helpers.find((known) => known.helper === kind);
      if (!helper?.count) return;
      // Not all at once in the beginning.
      const due = this.due.get(kind) ?? now + index * 300;
      const every = MOVES[kind].every / tempo;
      this.due.set(kind, now < due ? due : now + every);
      if (now >= due) this.showWork(helper, every, tempo);
    });
  }

  private showWork({ helper: kind, per_second, talent }: MineHelper, every: number, tempo: number) {
    const box = this.box().nativeElement;
    const target = box.getBoundingClientRect();
    const move = MOVES[kind];
    const duration = move.takes / tempo;
    const figures = this.scene().nativeElement.querySelectorAll<HTMLElement>(
      `[data-helper="${kind}"]`,
    );
    figures.forEach((figure, index) => {
      const { left, top, width, height } = figure.getBoundingClientRect();
      const x = target.left + target.width / 2 - left - width / 2;
      const y = target.top + target.height / 2 - top - height / 2;
      const delay = index * 90;
      const body = figure.firstElementChild!;
      body.animate(move.steps(x, y), { duration, delay, easing: 'steps(10)' });
      body.querySelector('.mine-beam')?.animate(
        [
          { opacity: 0, offset: 0.3 },
          { opacity: 1, offset: 0.34 },
          { opacity: 1, offset: 0.68 },
          { opacity: 0, offset: 0.72 },
        ],
        { duration, delay },
      );
      const hitsAt = delay + duration * move.hits;
      // What they have learned is there to be seen.
      if (move.shoots) shoot(body, box, move.shoots, hitsAt, 4 + talent);
      if (index > 0) return;
      crumble(box, this.world().tint, hitsAt);
      floatText(
        `+${formatShort((per_second * every) / 1000)}`,
        left + width / 2,
        top + height,
        false,
      );
      const push = PLACES[kind].left < 50 ? 4 : -4;
      // The tool of the user must not stop, so only the picture shakes.
      box.firstElementChild!.animate(
        [{ transform: 'none' }, { transform: `translateX(${push}px)` }, {}],
        { duration: 160, delay: hitsAt, easing: 'steps(3)' },
      );
      if (move.isHeavy) {
        this.shake(hitsAt);
      }
    });
  }

  private shake(delay = 0): void {
    this.wall().nativeElement.animate(
      [{}, { transform: 'translateY(5px)' }, { transform: 'translateY(-3px)' }, {}],
      { duration: 260, delay, easing: 'steps(6)' },
    );
  }
}
