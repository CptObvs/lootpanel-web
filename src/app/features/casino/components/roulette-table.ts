import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import {
  CasinoService,
  type RouletteBet,
  type RouletteField,
  type RouletteTable as Table,
} from '../../../shared/casino.service';
import { injectNow } from '../../../shared/clock';
import { Button } from '../../../shared/components/button';
import { Icon } from '../../../shared/components/icon';
import { Sprite } from '../../../shared/components/sprite';
import { UserName } from '../../../shared/components/user-name';
import { canAnimate } from '../../../shared/effects';
import { t } from '../../../shared/i18n/i18n';
import { trackLoading } from '../../../shared/loading';
import { formatChange, formatNumber, sum } from '../../../shared/numbers';
import { RouletteRound } from '../../../shared/roulette-round';
import { ToastService } from '../../../shared/toast.service';
import { amountOn, colorOf, place, WHEEL } from '../roulette';
import { playSound, playWheel } from '../sounds';
import { celebrate } from '../wins';
import { affordableChip, ChipChoice } from './chip-choice';
import { WinBanner } from './win-banner';

/** The wheel rolls by as a band: some turns before the result, and one more to look at. */
const TURNS = 4;
const STOPS_IN = 2;
const SPIN_MS = 3_200;
const TILE_REM = 3;

const NUMBERS = Array.from({ length: 36 }, (_, index) => index + 1);
const DOZENS = [1, 2, 3];
const HALVES: RouletteField[] = ['low', 'even', 'red', 'black', 'odd', 'high'];

/** One table for all users. The wheel turns after a minute, or as soon as nobody wants to wait. */
@Component({
  selector: 'app-roulette-table',
  imports: [Button, ChipChoice, Icon, Sprite, UserName, WinBanner],
  host: { class: 'block' },
  template: `
    <div class="relative overflow-hidden border-b border-line bg-canvas py-4 shadow-groove">
      <div
        #band
        class="flex w-max will-change-transform"
        [style.margin-left]="'50%'"
        [style.transform]="position(number())"
        aria-hidden="true"
      >
        @for (tile of tiles; track $index) {
          <span
            class="roulette grid h-12 w-12 shrink-0 place-items-center text-lg font-bold"
            [class]="'roulette-' + colorOf(tile)"
            >{{ tile }}</span
          >
        }
      </div>
      <i
        class="absolute inset-y-2 left-1/2 w-13 -translate-x-1/2 rounded-md border-3 border-accent"
        aria-hidden="true"
      ></i>
    </div>
    <div class="flex h-10 items-center gap-3 border-b border-line px-4 text-sm">
      <ol
        class="flex min-w-0 flex-1 gap-1 overflow-hidden"
        [attr.aria-label]="t().casino.lastNumbers"
      >
        @for (item of shown()?.numbers; track $index) {
          <li
            class="grid h-6 w-7 shrink-0 place-items-center rounded text-xs font-bold text-[#fff8e7] tabular-nums"
            [class]="'roulette-' + colorOf(item)"
          >
            {{ item }}
          </li>
        }
      </ol>
      @if (secondsLeft(); as seconds) {
        <span class="shrink-0 font-semibold tabular-nums" aria-hidden="true">{{
          t().casino.closesIn(seconds)
        }}</span>
      }
    </div>
    <div
      #outcome
      class="flex h-16 items-center justify-center gap-3 px-4 text-center"
      role="status"
    >
      @if (rolling()) {
        <span class="text-sm text-muted">{{ t().casino.rolling }}</span>
      } @else if (result(); as result) {
        <span
          class="grid h-9 min-w-9 place-items-center rounded px-1.5 text-lg font-bold text-[#fff8e7]"
          [class]="'roulette-' + colorOf(result.number)"
          >{{ result.number }}</span
        >
        @if (result.gain > 0) {
          <app-win-banner [gain]="result.gain" />
        } @else {
          <span class="text-sm text-muted">{{
            result.gain < 0 ? t().casino.lost(formatNumber(-result.gain)) : t().casino.even
          }}</span>
        }
      } @else {
        <span class="text-sm text-muted">{{ hint() }}</span>
      }
    </div>

    <div
      class="@container mx-auto max-w-3xl space-y-1.5 px-4 pb-4"
      role="group"
      [attr.aria-label]="t().casino.table"
    >
      <div class="flex flex-col gap-1.5 @min-[33rem]:flex-row">
        <button
          type="button"
          class="roulette roulette-green roulette-field @min-[33rem]:w-12"
          [disabled]="!canAdd()"
          [attr.aria-label]="label('0', 'number', 0)"
          (click)="bet('number', 0)"
        >
          0
          @if (on('number', 0); as amount) {
            <span class="roulette-chip">{{ amount }}</span>
          }
          @if (othersOn('number', 0); as amount) {
            <span class="roulette-chip roulette-chip-others">{{ amount }}</span>
          }
        </button>
        <div
          class="grid flex-1 grid-cols-6 gap-1.5 @min-[33rem]:grid-flow-col @min-[33rem]:grid-cols-none @min-[33rem]:grid-rows-3"
        >
          @for (field of numbers; track field) {
            <button
              type="button"
              class="roulette roulette-field"
              [class]="'roulette-' + colorOf(field)"
              [disabled]="!canAdd()"
              [attr.aria-label]="label('' + field, 'number', field)"
              (click)="bet('number', field)"
            >
              {{ field }}
              @if (on('number', field); as amount) {
                <span class="roulette-chip">{{ amount }}</span>
              }
              @if (othersOn('number', field); as amount) {
                <span class="roulette-chip roulette-chip-others">{{ amount }}</span>
              }
            </button>
          }
        </div>
      </div>
      <div class="grid grid-cols-3 gap-1.5 @min-[33rem]:ml-13.5">
        @for (dozen of dozens; track dozen) {
          <button
            type="button"
            class="dig-closed roulette-field"
            [disabled]="!canAdd()"
            [attr.aria-label]="label(t().casino.dozen(dozen), 'dozen', dozen)"
            (click)="bet('dozen', dozen)"
          >
            {{ t().casino.dozen(dozen) }}
            @if (on('dozen', dozen); as amount) {
              <span class="roulette-chip">{{ amount }}</span>
            }
            @if (othersOn('dozen', dozen); as amount) {
              <span class="roulette-chip roulette-chip-others">{{ amount }}</span>
            }
          </button>
        }
      </div>
      <div class="grid grid-cols-3 gap-1.5 @min-[33rem]:ml-13.5 @min-[33rem]:grid-cols-6">
        @for (field of halves; track field) {
          <button
            type="button"
            class="roulette-field @min-[33rem]:text-sm"
            [class]="
              field === 'red' || field === 'black' ? 'roulette roulette-' + field : 'dig-closed'
            "
            [disabled]="!canAdd()"
            [attr.aria-label]="label(t().casino.fields[field], field, null)"
            (click)="bet(field, null)"
          >
            {{ t().casino.fields[field] }}
            @if (on(field, null); as amount) {
              <span class="roulette-chip">{{ amount }}</span>
            }
            @if (othersOn(field, null); as amount) {
              <span class="roulette-chip roulette-chip-others">{{ amount }}</span>
            }
          </button>
        }
      </div>
    </div>

    <div #controls class="flex flex-wrap items-center justify-end gap-3 border-t border-line p-4">
      <app-chip-choice
        class="mr-auto"
        [value]="chip()"
        [coins]="left()"
        (chosen)="wish.set($event)"
      />
      @if (mine(); as mine) {
        <app-button variant="ghost" [disabled]="busy() || rolling()" (click)="leave()">{{
          t().casino.takeBack
        }}</app-button>
        <app-button
          [disabled]="mine.ready || rolling()"
          [loading]="busy()"
          (click)="send(mine.bets, true)"
          >{{ others().length > 0 ? t().casino.ready : t().casino.spinNow }}</app-button
        >
      } @else {
        <app-button variant="ghost" [disabled]="stake() === 0 || !canBet()" (click)="clear()">{{
          t().casino.clear
        }}</app-button>
        <app-button
          [disabled]="stake() === 0 || stake() > coins() || rolling()"
          [loading]="busy()"
          (click)="join()"
          >{{
            stake() > 0 ? t().casino.placeFor(formatNumber(stake())) : t().casino.place
          }}</app-button
        >
        @if (stake() > coins()) {
          <p class="w-full text-right text-xs text-bad" role="alert">{{ t().casino.tooFew }}</p>
        }
      }
    </div>

    @if (round.error()) {
      <p class="border-t border-line p-4 text-sm text-bad" role="alert">{{ round.error() }}</p>
    }
    @if (shown()?.players; as players) {
      @if (players.length > 0) {
        <section class="border-t border-line p-4">
          <h3 class="text-xs text-muted">{{ t().casino.atTheTable }}</h3>
          <ul class="mt-2 space-y-2 text-sm">
            @for (player of players; track player.user_id) {
              <li class="flex items-center gap-3">
                <app-user-name class="max-w-1/2 shrink-0 font-semibold" [user]="player" />
                <span class="min-w-0 flex-1 truncate text-xs text-muted">{{
                  betsOf(player.bets)
                }}</span>
                @if (player.ready) {
                  <app-icon name="check" class="text-good" />
                  <span class="sr-only">{{ t().casino.ready }}</span>
                }
                <span class="flex shrink-0 items-center gap-1 font-semibold tabular-nums">
                  <app-sprite class="size-4" name="coin" />{{ formatNumber(stakeOf(player.bets)) }}
                </span>
              </li>
            }
          </ul>
        </section>
      } @else if (shown()?.last_spin; as spin) {
        <section class="border-t border-line p-4">
          <h3 class="text-xs text-muted">{{ t().casino.lastRound }}</h3>
          <ul class="mt-2 space-y-2 text-sm">
            @for (item of spin.results; track item.user_id) {
              <li class="flex items-center justify-between gap-3">
                <app-user-name class="font-semibold" [user]="item" />
                <span
                  class="shrink-0 font-semibold tabular-nums"
                  [class]="item.won > item.stake ? 'text-good' : 'text-muted'"
                  >{{ formatChange(item.won - item.stake) }}</span
                >
              </li>
            }
          </ul>
        </section>
      }
    }
  `,
})
export class RouletteTable {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly formatChange = formatChange;
  protected readonly colorOf = colorOf;
  protected readonly numbers = NUMBERS;
  protected readonly dozens = DOZENS;
  protected readonly halves = HALVES;
  protected readonly tiles = Array.from({ length: TURNS }, () => WHEEL).flat();
  private readonly casino = inject(CasinoService);
  private readonly toast = inject(ToastService);
  private readonly currentUser = inject(AuthService).currentUser;
  protected readonly round = inject(RouletteRound);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly coins = input.required<number>();
  /** The balance has changed. Not before the wheel has stopped, as it would tell the result. */
  readonly changed = output();
  /** Where the user has won something. */
  readonly won = output<Element>();

  protected readonly wish = signal(5);
  /** What the user is about to bet. It stays after the round, so that another one is one click. */
  protected readonly bets = signal<RouletteBet[]>([]);
  protected readonly stake = computed(() => this.stakeOf(this.bets()));
  /** What can still be bet. Bets at the table are already paid. */
  protected readonly left = computed(() => this.coins() - (this.mine() ? 0 : this.stake()));
  protected readonly chip = computed(() => affordableChip(this.wish(), this.left()));
  protected readonly busy = signal(false);
  protected readonly rolling = signal(false);
  protected readonly number = signal(0);
  protected readonly result = signal<{ number: number; gain: number } | null>(null);
  /** The table before the spin, while the wheel is turning. */
  protected readonly shown = signal<Table | null>(null);
  protected readonly mine = computed(() =>
    this.shown()?.players.find(({ user_id }) => user_id === this.currentUser()?.id),
  );
  protected readonly others = computed(
    () => this.shown()?.players.filter((player) => player !== this.mine()) ?? [],
  );
  protected readonly canBet = computed(() => !this.mine() && !this.busy() && !this.rolling());
  protected readonly canAdd = computed(() => this.canBet() && this.chip() > 0);
  private readonly now = injectNow();
  protected readonly secondsLeft = computed(() => {
    const closesAt = this.round.closesAt();
    return closesAt === null || this.rolling()
      ? null
      : Math.max(1, Math.ceil((closesAt - this.now()) / 1_000));
  });
  protected readonly hint = computed(() => {
    const mine = this.mine();
    if (!mine) {
      if (this.coins() === 0) return t().casino.noCoins;
      return this.left() === 0 ? t().casino.allPlaced : t().casino.placeBets;
    }
    if (!mine.ready) return t().casino.youAreIn;
    return t().casino.waitsFor(this.others().filter(({ ready }) => !ready).length);
  });
  private readonly band = viewChild.required<ElementRef<HTMLElement>>('band');
  private readonly outcome = viewChild.required<ElementRef<HTMLElement>>('outcome');
  private readonly controls = viewChild.required<ElementRef<HTMLElement>>('controls');
  private readonly injector = inject(Injector);
  private keepsFocus = false;

  constructor() {
    effect(() => {
      const table = this.round.table();
      if (table) untracked(() => this.follow(table));
    });
  }

  protected on(field: RouletteField, pick: number | null): number {
    return amountOn(this.mine()?.bets ?? this.bets(), field, pick);
  }

  protected othersOn(field: RouletteField, pick: number | null): number {
    return sum(this.others().map(({ bets }) => amountOn(bets, field, pick)));
  }

  protected label(name: string, field: RouletteField, pick: number | null): string {
    const [own, others] = [this.on(field, pick), this.othersOn(field, pick)];
    return [
      name,
      own > 0 ? t().casino.placed(own) : '',
      others > 0 ? t().casino.placedByOthers(others) : '',
    ]
      .filter(Boolean)
      .join(', ');
  }

  protected stakeOf(bets: RouletteBet[]): number {
    return sum(bets.map(({ amount }) => amount));
  }

  /** For example "Red, 17". */
  protected betsOf(bets: RouletteBet[]): string {
    return bets
      .map(({ field, pick }) => {
        if (field === 'number') return `${pick}`;
        return field === 'dozen' ? t().casino.dozen(pick ?? 1) : t().casino.fields[field];
      })
      .join(', ');
  }

  protected bet(field: RouletteField, pick: number | null): void {
    this.result.set(null);
    playSound('chip');
    this.bets.update((bets) => place(bets, field, pick, this.chip()));
  }

  protected clear(): void {
    this.bets.set([]);
  }

  protected join(): void {
    this.result.set(null);
    playSound('chip');
    this.send(this.bets(), false);
  }

  protected leave(): void {
    this.send([], false);
  }

  protected send(bets: RouletteBet[], ready: boolean): void {
    this.keepsFocus = this.controls().nativeElement.contains(document.activeElement);
    trackLoading(this.busy, this.casino.bet(bets, ready))
      .then(
        (table) => {
          this.round.update(table);
          // Taking the bets back shows in the table itself.
          if (!ready && bets.length > 0) this.changed.emit();
        },
        (error: Error) => {
          this.toast.showError(error);
          this.round.load();
          this.changed.emit();
        },
      )
      .finally(() => this.restoreFocus());
  }

  /** The buttons change with the round, so the keyboard would lose its place. */
  private restoreFocus(): void {
    if (!this.keepsFocus) return;
    afterNextRender(
      () => {
        if (document.activeElement !== document.body) return;
        const buttons = this.controls().nativeElement.querySelectorAll<HTMLElement>(
          'app-button button:not([disabled])',
        );
        buttons.item(buttons.length - 1)?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  protected position(number: number, turn = STOPS_IN): string {
    const tile = turn * WHEEL.length + WHEEL.indexOf(number);
    return `translateX(${-(tile + 0.5) * TILE_REM}rem)`;
  }

  /** Shows the table, after the wheel if it has turned since the last time. */
  private async follow(table: Table): Promise<void> {
    if (this.rolling()) return;
    const before = this.shown();
    let isUnsettled = !!this.mine();
    const spin = table.last_spin;
    if (before && spin && spin.id !== before.last_spin?.id) {
      this.rolling.set(true);
      this.result.set(null);
      await this.roll(this.number(), spin.number);
      this.number.set(spin.number);
      this.rolling.set(false);
      const own = spin.results.find(({ user_id }) => user_id === this.currentUser()?.id);
      if (own) {
        this.finish(spin.number, own.won - own.stake);
        isUnsettled = false;
      }
    } else if (!before) {
      this.number.set(table.numbers[0] ?? 0);
    }
    this.shown.set(table);
    const mine = this.mine();
    if (mine) this.bets.set(mine.bets);
    // The round may have ended unseen, for example while the phone was locked.
    else if (isUnsettled) this.changed.emit();
    this.restoreFocus();
    const latest = this.round.table();
    if (latest && latest !== table) this.follow(latest);
  }

  private finish(number: number, gain: number): void {
    this.result.set({ number, gain });
    this.changed.emit();
    if (this.host.hidden) return;
    const outcome = this.outcome().nativeElement;
    celebrate(gain, outcome);
    if (gain > 0) this.won.emit(outcome);
  }

  private async roll(from: number, to: number): Promise<void> {
    const band = this.band().nativeElement;
    if (!canAnimate(band)) return;
    if (!this.host.hidden) playWheel(SPIN_MS / 1_000);
    const keyframes = [{ transform: this.position(from, 0) }, { transform: this.position(to) }];
    // Rejects when the user leaves the page meanwhile.
    await band
      .animate(keyframes, { duration: SPIN_MS, easing: 'cubic-bezier(0.1, 0.7, 0.1, 1)' })
      .finished.catch(() => undefined);
  }
}
