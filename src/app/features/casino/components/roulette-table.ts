import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/auth/auth.service';
import {
  CasinoService,
  type Reaction,
  type RouletteReaction,
  type RouletteBet,
  type RouletteField,
  type RouletteTable as Table,
} from '../../../shared/casino.service';
import { injectNow } from '../../../shared/clock';
import { Button } from '../../../shared/components/button';
import { Icon } from '../../../shared/components/icon';
import { Sprite } from '../../../shared/components/sprite';
import { UserName } from '../../../shared/components/user-name';
import { t } from '../../../shared/i18n/i18n';
import { InstancesService } from '../../../shared/instances.service';
import { trackLoading } from '../../../shared/loading';
import { formatChange, formatNumber, sum } from '../../../shared/numbers';
import { RouletteRound } from '../../../shared/roulette-round';
import { ToastService } from '../../../shared/toast.service';
import { injectFocusKeeper } from '../focus-keeper';
import { amountOn, colorOf, place, wins } from '../roulette';
import { playSound } from '../sounds';
import { celebrate } from '../wins';
import { affordableChip, ChipChoice } from './chip-choice';
import { RouletteStrip } from './roulette-strip';
import { WinBanner } from './win-banner';

/** How long the table shows what has won. */
const LANDED_MS = 4_000;

const REACTIONS: Reaction[] = ['heart', 'crown', 'ghost'];
const MAX_REACTIONS = 5;
/** As in casino.css. */
const REACTION_MS = 1_500;

const NUMBERS = Array.from({ length: 36 }, (_, index) => index + 1);
const DOZENS = [1, 2, 3];
const HALVES: RouletteField[] = ['low', 'even', 'red', 'black', 'odd', 'high'];

/** One table for all users. The wheel turns after a minute, or as soon as nobody wants to wait. */
@Component({
  selector: 'app-roulette-table',
  imports: [Button, ChipChoice, Icon, NgTemplateOutlet, RouletteStrip, Sprite, UserName, WinBanner],
  host: { class: 'block' },
  template: `
    <div class="casino-top">
      <app-roulette-strip [number]="number()" [landed]="landed() !== null" />
      @for (item of reactions(); track item) {
        <span class="reaction" [style.left.%]="item.place" aria-hidden="true">
          <app-sprite class="size-8" [name]="item.reaction" />{{ item.username }}
        </span>
      }
      <div class="flex h-13 items-center gap-3 px-3 md:h-14 md:px-4">
        <div
          #outcome
          class="flex min-w-0 flex-1 items-center justify-center gap-3 text-center"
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
        @if (secondsLeft(); as seconds) {
          <span
            class="shrink-0 text-sm font-semibold tabular-nums"
            [class.casino-hurry]="seconds <= 5"
            aria-hidden="true"
            >{{ t().casino.closesIn(seconds) }}</span
          >
        } @else if (rolling() || landed()) {
          <!-- On phones, the result needs the place. -->
          <div
            class="flex shrink-0"
            [class.max-sm:hidden]="!rolling()"
            role="group"
            [attr.aria-label]="t().casino.reactions.title"
          >
            @for (reaction of allReactions; track reaction) {
              <button
                type="button"
                class="reaction-button"
                [attr.aria-label]="t().casino.reactions[reaction]"
                [title]="t().casino.reactions[reaction]"
                (click)="react(reaction)"
              >
                <app-sprite class="size-6" [name]="reaction" />
              </button>
            }
          </div>
        }
      </div>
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
    </div>

    <ng-template #chips let-field="field" let-pick="pick">
      @if (on(field, pick); as amount) {
        <span class="roulette-chip" [class]="fateOf(field, pick)">{{ amount }}</span>
      }
      @if (othersOn(field, pick); as amount) {
        <span class="roulette-chip roulette-chip-others" [class]="fateOf(field, pick)">{{
          amount
        }}</span>
      }
    </ng-template>
    <div
      class="@container mx-auto max-w-3xl space-y-1.5 px-4 pb-4"
      role="group"
      [attr.aria-label]="t().casino.table"
    >
      <div class="flex flex-col gap-1.5 @min-[33rem]:flex-row">
        <button
          type="button"
          class="roulette roulette-green roulette-field @min-[33rem]:w-12"
          [class.roulette-hit]="hits('number', 0)"
          [disabled]="!canAdd()"
          [attr.aria-label]="label('0', 'number', 0)"
          (click)="bet('number', 0)"
        >
          0
          <ng-container
            [ngTemplateOutlet]="chips"
            [ngTemplateOutletContext]="{ field: 'number', pick: 0 }"
          />
        </button>
        <div
          class="grid flex-1 grid-cols-6 gap-1.5 @min-[33rem]:grid-flow-col @min-[33rem]:grid-cols-none @min-[33rem]:grid-rows-3"
        >
          @for (field of numbers; track field) {
            <button
              type="button"
              class="roulette roulette-field"
              [class]="'roulette-' + colorOf(field)"
              [class.roulette-hit]="hits('number', field)"
              [disabled]="!canAdd()"
              [attr.aria-label]="label('' + field, 'number', field)"
              (click)="bet('number', field)"
            >
              {{ field }}
              <ng-container
                [ngTemplateOutlet]="chips"
                [ngTemplateOutletContext]="{ field: 'number', pick: field }"
              />
            </button>
          }
        </div>
      </div>
      <div class="grid grid-cols-3 gap-1.5 @min-[33rem]:ml-13.5">
        @for (dozen of dozens; track dozen) {
          <button
            type="button"
            class="dig-closed roulette-field"
            [class.roulette-hit]="hits('dozen', dozen)"
            [disabled]="!canAdd()"
            [attr.aria-label]="label(t().casino.dozen(dozen), 'dozen', dozen)"
            (click)="bet('dozen', dozen)"
          >
            {{ t().casino.dozen(dozen) }}
            <ng-container
              [ngTemplateOutlet]="chips"
              [ngTemplateOutletContext]="{ field: 'dozen', pick: dozen }"
            />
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
            [class.roulette-hit]="hits(field, null)"
            [disabled]="!canAdd()"
            [attr.aria-label]="label(t().casino.fields[field], field, null)"
            (click)="bet(field, null)"
          >
            {{ t().casino.fields[field] }}
            <ng-container
              [ngTemplateOutlet]="chips"
              [ngTemplateOutletContext]="{ field: field, pick: null }"
            />
          </button>
        }
      </div>
    </div>

    <div
      #controls
      class="casino-controls flex flex-wrap items-center justify-end gap-3 border-t border-line p-4 max-sm:py-3"
    >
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
              <li class="flex items-center gap-3">
                <app-user-name class="min-w-0 font-semibold" [user]="item" />
                @if (item === best()) {
                  <app-sprite class="size-5 shrink-0" name="crown" />
                }
                <span
                  class="ml-auto shrink-0 font-semibold tabular-nums"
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
  /** What the ball has just hit, with those who had bet before. */
  protected readonly landed = signal<{ number: number; players: Table['players'] } | null>(null);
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
  /** Who has won the most in the last round, unless they were alone. */
  protected readonly best = computed(() => {
    const results = this.shown()?.last_spin?.results ?? [];
    if (results.length < 2) return null;
    const winners = results.filter(({ won, stake }) => won > stake);
    return winners.reduce<(typeof winners)[0] | null>(
      (best, item) => (best && best.won - best.stake >= item.won - item.stake ? best : item),
      null,
    );
  });
  protected readonly allReactions = REACTIONS;
  /** What rises from the strip at the moment, each at its place from the left. */
  protected readonly reactions = signal<(RouletteReaction & { place: number })[]>([]);
  private readonly strip = viewChild.required(RouletteStrip);
  private readonly outcome = viewChild.required<ElementRef<HTMLElement>>('outcome');
  private readonly controls = viewChild.required<ElementRef<HTMLElement>>('controls');
  private readonly focus = injectFocusKeeper(() => this.controls().nativeElement);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  constructor() {
    effect(() => {
      const table = this.round.table();
      if (table) untracked(() => this.follow(table));
    });
    inject(InstancesService)
      .events$.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event.type === 'reaction') this.showReaction(event.reaction);
      });
  }

  protected on(field: RouletteField, pick: number | null): number {
    return amountOn(this.mine()?.bets ?? this.bets(), field, pick);
  }

  protected othersOn(field: RouletteField, pick: number | null): number {
    const others = this.landed()?.players ?? this.others();
    return sum(others.map(({ bets }) => amountOn(bets, field, pick)));
  }

  protected hits(field: RouletteField, pick: number | null): boolean {
    const landed = this.landed();
    return landed !== null && wins(field, pick, landed.number);
  }

  /** Whether the chips of a field have won or lost. */
  protected fateOf(field: RouletteField, pick: number | null): string {
    if (!this.landed()) return '';
    return this.hits(field, pick) ? 'roulette-chip-won' : 'roulette-chip-lost';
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
    this.landed.set(null);
    playSound('chip');
    this.bets.update((bets) => place(bets, field, pick, this.chip()));
  }

  protected clear(): void {
    this.bets.set([]);
  }

  protected join(): void {
    this.result.set(null);
    this.landed.set(null);
    playSound('chip');
    this.send(this.bets(), false);
  }

  protected leave(): void {
    this.send([], false);
  }

  protected send(bets: RouletteBet[], ready: boolean): void {
    this.focus.remember();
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
      .finally(() => this.focus.restore());
  }

  protected react(reaction: Reaction): void {
    this.casino.react(reaction).catch(this.toast.showError);
  }

  private showReaction(reaction: RouletteReaction): void {
    const shown = { ...reaction, place: 15 + Math.random() * 70 };
    this.reactions.update((others) => [...others.slice(1 - MAX_REACTIONS), shown]);
    setTimeout(
      () => this.reactions.update((others) => others.filter((other) => other !== shown)),
      REACTION_MS,
    );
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
      this.landed.set(null);
      const others = this.others();
      await this.strip().spin(spin.number, !this.host.hidden);
      if (this.destroyRef.destroyed) return;
      this.number.set(spin.number);
      // Not before the strip shows the new number, otherwise the old one would flash up.
      afterNextRender(() => this.strip().reset(), { injector: this.injector });
      this.rolling.set(false);
      this.showLanded(spin.number, others);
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
    this.focus.restore();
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

  private showLanded(number: number, players: Table['players']): void {
    const landed = { number, players };
    this.landed.set(landed);
    setTimeout(() => this.landed.update((now) => (now === landed ? null : now)), LANDED_MS);
  }
}
