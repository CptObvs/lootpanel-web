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
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { BlackjackRound } from '../../../shared/blackjack-round';
import {
  type BlackjackPlayer,
  type BlackjackTable as Table,
  CasinoService,
} from '../../../shared/casino.service';
import { injectNow } from '../../../shared/clock';
import { Button } from '../../../shared/components/button';
import { Icon } from '../../../shared/components/icon';
import { Sprite } from '../../../shared/components/sprite';
import { UserName } from '../../../shared/components/user-name';
import { canAnimate } from '../../../shared/effects';
import { t } from '../../../shared/i18n/i18n';
import { trackLoading } from '../../../shared/loading';
import { formatChange, formatNumber, formatShort, sum } from '../../../shared/numbers';
import { ToastService } from '../../../shared/toast.service';
import {
  canSplit,
  endOf,
  framesTo,
  SEATS,
  seatsFor,
  totalOf,
  type View,
  viewOf,
} from '../blackjack';
import type { PlayedRound } from '../casino-xp';
import { MAX_BET } from '../roulette';
import { injectFocusKeeper } from '../focus-keeper';
import { playSound } from '../sounds';
import { celebrate } from '../wins';
import { ReactionButtons, RisingReactions } from './table-reactions';
import { ChipChoice } from './chip-choice';
import { PlayingCard } from './playing-card';
import { WinBanner } from './win-banner';

const DEAL_MS = 130;
/** The dealer takes a little more time. */
const DRAW_MS = 380;
const FLIGHT_MS = 220;
/** Nobody waits longer than this for all cards together. */
const MAX_MS = 2_000;
/** If the next round has already begun, the results stay for so long. */
const RESULTS_MS = 1_500;
/** Before that, there is no hurry. */
const SHOWN_SECONDS = 10;

const usersOf = (players: BlackjackPlayer[]): string[] => [
  ...new Set(players.map(({ user_id }) => user_id)),
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** One table for all users. They all play against the same dealer and at the same time. */
@Component({
  selector: 'app-blackjack-table',
  imports: [
    Button,
    ChipChoice,
    Icon,
    PlayingCard,
    ReactionButtons,
    RisingReactions,
    Sprite,
    UserName,
    WinBanner,
  ],
  host: { class: 'block' },
  template: `
    <div class="@container relative">
      <app-rising-reactions class="top-1/4" game="blackjack" />
      <div class="felt">
        <section class="felt-dealer" [attr.aria-label]="t().casino.dealer">
          <h3 class="felt-label">
            {{ t().casino.dealer }}
            @if (view().dealer.length > 0) {
              <span class="felt-total">{{ totalOf(view().dealer) }}</span>
            }
          </h3>
          <div class="hand">
            @for (card of view().dealer; track $index) {
              <app-playing-card [card]="card" />
            }
          </div>
        </section>
        <div #deck class="felt-deck" aria-hidden="true">
          <app-sprite class="size-8" name="chest" />
        </div>
        <p class="felt-timer" aria-hidden="true">{{ timer() }}</p>

        <svg class="felt-print" viewBox="0 0 400 46" role="img" [attr.aria-label]="t().casino.felt">
          <path id="felt-arc" d="M8 8 Q200 62 392 8" fill="none" />
          <text text-anchor="middle">
            <textPath href="#felt-arc" startOffset="50%">{{ t().casino.felt }}</textPath>
          </text>
        </svg>
        <p class="felt-pot">
          <span class="flex items-center gap-1.5"
            ><app-sprite class="size-5" name="sack" />
            <b class="tabular-nums">{{
              t().casino.pot(formatNumber(round.table()?.pot ?? 0))
            }}</b></span
          >
          <span>{{
            !dealing() && fromPot() > 0
              ? t().casino.fromPot(formatNumber(fromPot()))
              : t().casino.potHint
          }}</span>
        </p>

        <ul class="felt-seats" [attr.aria-label]="t().casino.atTheTable">
          @for (hands of seats(); track $index) {
            @let player = hands[0];
            <li
              class="felt-seat"
              [class.felt-seat-active]="hands.some(isThinking)"
              [class.felt-seat-lost]="player?.result && gainOf(hands) < 0"
              [attr.aria-hidden]="player ? null : true"
            >
              @if (player) {
                <div class="flex justify-center gap-1" [class.hand-split]="hands.length > 1">
                  @for (hand of hands; track hand.hand) {
                    <div class="hand hand-small">
                      @for (card of hand.cards; track $index) {
                        <app-playing-card [card]="card" />
                      }
                    </div>
                  }
                </div>
                <app-user-name class="max-w-full text-xs font-semibold" [user]="player" />
                @if (player.cards.length > 0) {
                  <span class="felt-total">{{ totalsOf(hands) }}</span>
                }
                <p class="flex h-5 items-center gap-1 text-xs tabular-nums">
                  @if (player.result) {
                    @let gain = gainOf(hands);
                    <span class="sr-only">{{ t().casino.results[resultOf(hands)!] }}</span>
                    <span class="font-bold" [class.text-accent]="gain > 0">{{
                      formatChange(gain)
                    }}</span>
                  } @else {
                    <span class="felt-bet" [title]="t().casino.placed(betOf(hands))">{{
                      formatShort(betOf(hands))
                    }}</span>
                    @if (hands.some(isThinking)) {
                      <span class="thinking" [title]="t().casino.thinking"
                        ><i></i><i></i><i></i
                        ><span class="sr-only">{{ t().casino.thinking }}</span></span
                      >
                    } @else if (player.cards.length > 0) {
                      <app-icon name="check" class="size-4" />
                      <span class="sr-only">{{ t().casino.done }}</span>
                    } @else {
                      <span class="sr-only">{{ t().casino.nextRound }}</span>
                    }
                  }
                </p>
              }
            </li>
          }
        </ul>

        <section class="felt-front" [attr.aria-label]="mine() ? t().casino.you : null">
          <div class="flex justify-center gap-4" [class.hand-split]="front().length > 1">
            @for (hand of front(); track hand.hand) {
              <div
                class="hand hand-own"
                [class.hand-waits]="front().length > 1 && hand !== mine() && isSeated()"
              >
                @for (card of hand.cards; track $index) {
                  <app-playing-card [card]="card" />
                } @empty {
                  <i class="felt-place"></i><i class="felt-place"></i>
                }
              </div>
            } @empty {
              <div class="hand hand-own"><i class="felt-place"></i><i class="felt-place"></i></div>
            }
          </div>
          <p class="felt-label">
            @if (front()[0]; as first) {
              @if (mine()) {
                {{ t().casino.you }}
              } @else {
                <app-user-name [user]="first" />
              }
              @if (first.cards.length > 0) {
                <span class="felt-total">{{ totalsOf(front()) }}</span>
              }
              <span class="felt-bet" [title]="t().casino.placed(betOf(front()))">{{
                formatNumber(betOf(front()))
              }}</span>
            }
          </p>
        </section>
      </div>
    </div>

    <div class="flex h-16 items-center gap-2 px-3">
      <div
        #outcome
        class="felt-outcome flex min-w-0 flex-1 items-center justify-center gap-3 text-center text-sm"
        role="status"
      >
        @if (dealing()) {
          <!-- The cards tell. -->
        } @else if (resultOf(hands()); as result) {
          @if (result === 'lost') {
            <span class="text-muted">{{ t().casino.lost(formatNumber(-gain())) }}</span>
          } @else {
            <!-- The banner says that it is won. -->
            @if (result !== 'won') {
              <span class="text-base font-bold">{{ t().casino.results[result] }}</span>
            }
            @if (gain() > 0) {
              <app-win-banner [gain]="gain()" />
            }
          }
        } @else {
          <span class="text-muted">{{ hint() }}</span>
          @if (isPlaying()) {
            <span class="sr-only">{{ t().casino.yourTotal(totalOf(mine()!.cards)) }}</span>
          }
        }
      </div>
      @if (others().length > 0) {
        <app-reaction-buttons game="blackjack" />
      }
    </div>

    <div
      #controls
      class="flex min-h-19 flex-wrap items-center justify-end gap-1.5 border-t border-line px-3 py-4 [&_.button]:px-2 sm:gap-2"
    >
      @if (isPlaying()) {
        <app-button
          variant="ghost"
          class="mr-auto"
          [disabled]="!canMove() || mine()!.cards.length !== 2 || mine()!.bet > coins()"
          (click)="play(casino.move('double'))"
          >{{ t().casino.double }}</app-button
        >
        <app-button
          variant="secondary"
          [disabled]="!canMove() || !isPair() || mine()!.bet > coins()"
          (click)="play(casino.move('split'))"
          >{{ t().casino.split }}</app-button
        >
        <app-button
          variant="secondary"
          [disabled]="!canMove()"
          (click)="play(casino.move('stand'))"
          >{{ t().casino.stand }}</app-button
        >
        <app-button [disabled]="!canMove()" (click)="play(casino.move('hit'))">{{
          t().casino.hit
        }}</app-button>
      } @else {
        <app-chip-choice
          class="mr-auto"
          [value]="null"
          [coins]="isSeated() ? 0 : most() - bet()"
          (chosen)="raise($event)"
        />
        <div class="flex items-center gap-1 max-sm:mr-auto">
          <p class="flex h-11 items-center gap-1.5 text-lg font-extrabold tabular-nums">
            <span class="sr-only">{{ t().casino.yourBet }}</span>
            <app-sprite class="size-6" name="coin" />{{ formatNumber(bet()) }}
          </p>
          <app-button
            variant="ghost"
            [label]="t().casino.clearBet"
            [disabled]="isSeated() || bet() === 0"
            (click)="wish.set(0)"
            ><app-icon name="close"
          /></app-button>
          <app-button
            variant="ghost"
            [disabled]="isSeated() || bet() === most()"
            (click)="raise(most())"
            >{{ t().casino.most }}</app-button
          >
        </div>
        <app-button
          [disabled]="!canSit() || bet() === 0"
          [loading]="busy()"
          (click)="play(casino.sitDown(bet()))"
          >{{
            view().dealer.length > 0 && !view().isOver ? t().casino.place : t().casino.deal
          }}</app-button
        >
      }
    </div>
    @if (round.error()) {
      <p class="border-t border-line p-4 text-sm text-bad" role="alert">{{ round.error() }}</p>
    }
  `,
})
export class BlackjackTable {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly formatShort = formatShort;
  protected readonly formatChange = formatChange;
  protected readonly totalOf = totalOf;
  protected readonly casino = inject(CasinoService);
  protected readonly round = inject(BlackjackRound);
  private readonly toast = inject(ToastService);
  private readonly currentUser = inject(AuthService).currentUser;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  readonly coins = input.required<number>();
  /** The balance has changed. Not before the cards are turned over, as it would tell the result. */
  readonly changed = output();
  /** Where the user has won something. */
  readonly won = output<Element>();
  /** A round is over, whether the user has won or not. */
  readonly played = output<PlayedRound>();

  private readonly outcome = viewChild.required<ElementRef<HTMLElement>>('outcome');
  private readonly deck = viewChild.required<ElementRef<HTMLElement>>('deck');
  private readonly controls = viewChild.required<ElementRef<HTMLElement>>('controls');
  private readonly focus = injectFocusKeeper(() => this.controls().nativeElement);

  protected readonly wish = signal(5);
  protected readonly most = computed(() => Math.min(MAX_BET, this.coins()));
  /** Stays after the round, so that another one is one click. */
  protected readonly bet = computed(() => Math.min(this.wish(), this.most()));
  protected readonly busy = signal(false);
  /** Cards are on their way. */
  protected readonly dealing = signal(false);
  protected readonly view = signal<View>({ dealer: [], players: [], isOver: false });
  /** Two after a split. */
  protected readonly hands = computed(() => this.find(this.view().players));
  /** The one to play now. */
  protected readonly mine = computed(
    (): BlackjackPlayer | undefined => this.hands().find(({ done }) => !done) ?? this.hands()[0],
  );
  /** What counts for the experience after this round, or the next one. */
  readonly stake = computed(() =>
    this.hands().some(({ result }) => result === null) ? this.betOf(this.hands()) : this.bet(),
  );
  protected readonly gain = computed(() => this.gainOf(this.hands()));
  protected readonly fromPot = computed(() => sum(this.hands().map(({ pot }) => pot)));
  protected readonly isPair = computed(
    () => this.hands().length === 1 && canSplit(this.hands()[0].cards),
  );
  /** Has bet and waits for cards or the result. */
  protected readonly isSeated = computed(() => this.mine()?.result === null);
  protected readonly isPlaying = computed(() => this.isSeated() && this.mine()!.cards.length > 0);
  protected readonly canMove = computed(
    () => this.isPlaying() && !this.mine()!.done && !this.dealing() && !this.busy(),
  );
  private readonly isFull = computed(
    () => usersOf(this.view().players.filter(({ result }) => result === null)).length >= SEATS,
  );
  protected readonly canSit = computed(
    () => !this.isSeated() && !this.isFull() && !this.dealing() && !this.busy(),
  );
  /** The hands of each of them. */
  protected readonly others = computed(() => {
    const others = this.view().players.filter((player) => !this.hands().includes(player));
    return usersOf(others).map((id) => others.filter(({ user_id }) => user_id === id));
  });
  /** A full table needs the place of those who only watch. */
  protected readonly front = computed(() =>
    this.mine() ? this.hands() : (this.others().at(SEATS - 1) ?? []),
  );
  private readonly places = linkedSignal<string[], (string | null)[]>({
    source: () => this.others().map(([{ user_id }]) => user_id),
    computation: (ids, before) =>
      seatsFor(before?.value ?? Array.from({ length: SEATS - 1 }, () => null), ids),
  });
  protected readonly seats = computed(() =>
    this.places().map((id) => this.others().find(([{ user_id }]) => user_id === id) ?? []),
  );
  private readonly now = injectNow();
  protected readonly timer = computed(() => {
    const closesAt = this.round.closesAt();
    if (closesAt === null || this.dealing()) return '';
    const seconds = Math.max(1, Math.ceil((closesAt - this.now()) / 1_000));
    if (this.view().isOver || this.view().dealer.length === 0) return t().casino.cardsIn(seconds);
    return seconds <= SHOWN_SECONDS ? t().casino.timeLeft(seconds) : '';
  });
  protected readonly hint = computed(() => {
    const { players, dealer, isOver } = this.view();
    const isRunning = dealer.length > 0 && !isOver;
    if (this.isPlaying()) {
      return this.mine()!.done
        ? t().casino.waitsFor(usersOf(players.filter(this.isThinking)).length)
        : t().casino.yourTurn;
    }
    if (this.isSeated()) return isRunning ? t().casino.nextRound : t().casino.youAreIn;
    if (this.isFull()) return t().casino.tableFull;
    if (this.coins() === 0) return t().casino.noCoins;
    return isRunning ? t().casino.joinNext : t().casino.blackjackRules;
  });
  /** What the server has told last. */
  private table: Table | null = null;
  private showsLast = false;
  private isFollowing = false;

  constructor() {
    effect(() => {
      const table = this.round.table();
      if (table) untracked(() => this.follow(table));
    });
  }

  protected isThinking({ cards, done }: BlackjackPlayer): boolean {
    return cards.length > 0 && !done;
  }

  protected betOf(hands: BlackjackPlayer[]): number {
    return sum(hands.map(({ bet }) => bet));
  }

  protected gainOf(hands: BlackjackPlayer[]): number {
    return sum(hands.map(({ won, bet }) => won - bet));
  }

  /** For example "18", or "12 / 20" after a split. */
  protected totalsOf(hands: BlackjackPlayer[]): string {
    return hands.map(({ cards }) => totalOf(cards)).join(' / ');
  }

  /** Two hands count together. Null until the end of the round. */
  protected resultOf(hands: BlackjackPlayer[]): BlackjackPlayer['result'] {
    if (hands.length < 2) return hands[0]?.result ?? null;
    if (hands.some(({ result }) => result === null)) return null;
    const gain = this.gainOf(hands);
    return gain > 0 ? 'won' : gain < 0 ? 'lost' : 'draw';
  }

  protected raise(coins: number): void {
    playSound('chip');
    this.wish.set(Math.min(this.most(), this.bet() + coins));
  }

  protected play(move: Promise<Table>): void {
    this.focus.remember();
    trackLoading(this.busy, move)
      .then(
        (table) => this.round.update(table),
        (error: Error) => {
          this.toast.showError(error);
          this.round.load();
          this.changed.emit();
        },
      )
      .finally(() => this.focus.restore());
  }

  /** The hands of the user. */
  private find(players: BlackjackPlayer[] = []): BlackjackPlayer[] {
    return players.filter(({ user_id }) => user_id === this.currentUser()?.id);
  }

  /** Shows the table, after the end of a round if there was one since the last time. */
  private async follow(table: Table): Promise<void> {
    if (this.isFollowing) return;
    const before = this.table;
    this.table = table;
    const last = table.last_round;
    let isPaid = this.betOf(this.find(before?.players)) !== this.betOf(this.find(table.players));
    if (!before) this.view.set(viewOf(table, false));
    else {
      this.isFollowing = true;
      if (last && last.id !== before.last_round?.id) {
        await this.show(endOf(last, table));
        this.showsLast = true;
        const mine = this.find(last.players);
        if (mine.length > 0) {
          isPaid = true;
          this.finish(this.gainOf(mine), this.betOf(mine));
        }
        if (table.dealer.length > 0) await wait(RESULTS_MS);
      }
      await this.show(viewOf(table, this.showsLast));
      this.isFollowing = false;
    }
    if (this.destroyRef.destroyed) return;
    // Also if the round has ended unseen, for example while the phone was locked.
    if (before && isPaid) this.changed.emit();
    this.focus.restore();
    const latest = this.round.table();
    if (latest && latest !== table) this.follow(latest);
  }

  private finish(gain: number, stake: number): void {
    if (this.host.hidden || this.destroyRef.destroyed) return;
    const outcome = this.outcome().nativeElement;
    this.played.emit({ stake, table: outcome });
    celebrate(gain, outcome);
    if (gain > 0) this.won.emit(outcome);
  }

  /** Card by card, or at once for those who do not see it or do not want it to move. */
  private async show(view: View): Promise<void> {
    if (!canAnimate(this.host) || this.host.hidden || document.hidden) {
      this.view.set(view);
      return;
    }
    const frames = framesTo(this.view(), view);
    const pause = MAX_MS / frames.length;
    this.dealing.set(frames.length > 1);
    for (const [index, frame] of frames.entries()) {
      const cards = this.cards();
      const isTurned = frame.dealer.length > 1 && this.view().dealer.at(1) !== frame.dealer[1];
      this.view.set(frame);
      if (this.destroyRef.destroyed) return;
      await new Promise<void>((resolve) =>
        afterNextRender(() => resolve(), { injector: this.injector }),
      );
      const added = this.cards().filter((card) => !cards.includes(card));
      added.forEach((card) => this.fly(card));
      if (added.length > 0 || isTurned) playSound('card');
      if (index === frames.length - 1) break;
      const isDrawing = frame.dealer.length > 1 && !frame.dealer.includes(null);
      await wait(Math.min(pause, isDrawing ? DRAW_MS : DEAL_MS));
      if (this.destroyRef.destroyed) return;
    }
    this.dealing.set(false);
  }

  private cards(): Element[] {
    return [...this.host.querySelectorAll('app-playing-card')];
  }

  /** From the deck to where it lies. */
  private fly(card: Element): void {
    const from = this.deck().nativeElement.getBoundingClientRect();
    const to = card.getBoundingClientRect();
    const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) rotate(30deg)`;
    card.animate([{ transform: start }, {}], { duration: FLIGHT_MS, easing: 'ease-out' });
  }
}
