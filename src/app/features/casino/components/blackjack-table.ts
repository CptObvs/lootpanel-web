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
import { formatChange, formatNumber } from '../../../shared/numbers';
import { ToastService } from '../../../shared/toast.service';
import { endOf, framesTo, SEATS, seatsFor, totalOf, type View, viewOf } from '../blackjack';
import { injectFocusKeeper } from '../focus-keeper';
import { playSound } from '../sounds';
import { celebrate } from '../wins';
import { affordableChip, ChipChoice } from './chip-choice';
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

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** One table for all users. They all play against the same dealer and at the same time. */
@Component({
  selector: 'app-blackjack-table',
  imports: [Button, ChipChoice, Icon, PlayingCard, Sprite, UserName, WinBanner],
  host: { class: 'block' },
  template: `
    <div class="@container">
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

        <ul class="felt-seats" [attr.aria-label]="t().casino.atTheTable">
          @for (player of seats(); track $index) {
            <li
              class="felt-seat"
              [class.felt-seat-active]="player && isThinking(player)"
              [class.felt-seat-lost]="player?.result === 'lost'"
              [attr.aria-hidden]="player ? null : true"
            >
              @if (player) {
                <div class="hand hand-small">
                  @for (card of player.cards; track $index) {
                    <app-playing-card [card]="card" />
                  }
                </div>
                <app-user-name class="max-w-full text-xs font-semibold" [user]="player" />
                @if (player.cards.length > 0) {
                  <span class="felt-total">{{ totalOf(player.cards) }}</span>
                }
                <p class="flex h-5 items-center gap-1 text-xs tabular-nums">
                  @if (player.result; as result) {
                    <span class="sr-only">{{ t().casino.results[result] }}</span>
                    <span
                      class="font-bold"
                      [class.text-accent]="result === 'won' || result === 'blackjack'"
                      >{{ formatChange(player.won - player.bet) }}</span
                    >
                  } @else {
                    <span class="felt-bet" [title]="t().casino.placed(player.bet)">{{
                      player.bet
                    }}</span>
                    @if (isThinking(player)) {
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

        <section class="felt-front" [attr.aria-label]="front() === mine() ? t().casino.you : null">
          <div class="hand hand-own">
            @for (card of front()?.cards; track $index) {
              <app-playing-card [card]="card" />
            } @empty {
              <i class="felt-place"></i><i class="felt-place"></i>
            }
          </div>
          <p class="felt-label">
            @if (front(); as front) {
              @if (front === mine()) {
                {{ t().casino.you }}
              } @else {
                <app-user-name [user]="front" />
              }
              @if (front.cards.length > 0) {
                <span class="felt-total">{{ totalOf(front.cards) }}</span>
              }
              <span class="felt-bet" [title]="t().casino.placed(front.bet)">{{ front.bet }}</span>
            }
          </p>
        </section>
      </div>
    </div>

    <div
      #outcome
      class="flex h-16 items-center justify-center gap-3 px-4 text-center text-sm"
      role="status"
    >
      @if (dealing()) {
        <!-- The cards tell. -->
      } @else if (mine()?.result; as result) {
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

    <div
      #controls
      class="flex min-h-19 flex-wrap items-center justify-end gap-2 border-t border-line p-4"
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
          [disabled]="!canMove()"
          (click)="play(casino.move('stand'))"
          >{{ t().casino.stand }}</app-button
        >
        <app-button [disabled]="!canMove()" (click)="play(casino.move('hit'))">{{
          t().casino.hit
        }}</app-button>
      } @else {
        <app-chip-choice
          class="mr-auto max-sm:w-auto!"
          [value]="chip()"
          [coins]="isSeated() ? 0 : coins()"
          (chosen)="wish.set($event)"
        />
        <app-button
          [disabled]="!canSit() || chip() === 0"
          [loading]="busy()"
          (click)="play(casino.sitDown(chip()))"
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

  private readonly outcome = viewChild.required<ElementRef<HTMLElement>>('outcome');
  private readonly deck = viewChild.required<ElementRef<HTMLElement>>('deck');
  private readonly controls = viewChild.required<ElementRef<HTMLElement>>('controls');
  private readonly focus = injectFocusKeeper(() => this.controls().nativeElement);

  protected readonly wish = signal(5);
  protected readonly chip = computed(() => affordableChip(this.wish(), this.coins()));
  protected readonly busy = signal(false);
  /** Cards are on their way. */
  protected readonly dealing = signal(false);
  protected readonly view = signal<View>({ dealer: [], players: [], isOver: false });
  protected readonly mine = computed(() => this.find(this.view().players));
  protected readonly gain = computed(() => (this.mine()?.won ?? 0) - (this.mine()?.bet ?? 0));
  /** Has bet and waits for cards or the result. */
  protected readonly isSeated = computed(() => this.mine()?.result === null);
  protected readonly isPlaying = computed(() => this.isSeated() && this.mine()!.cards.length > 0);
  protected readonly canMove = computed(
    () => this.isPlaying() && !this.mine()!.done && !this.dealing() && !this.busy(),
  );
  private readonly isFull = computed(
    () => this.view().players.filter(({ result }) => result === null).length >= SEATS,
  );
  protected readonly canSit = computed(
    () => !this.isSeated() && !this.isFull() && !this.dealing() && !this.busy(),
  );
  private readonly others = computed(() =>
    this.view().players.filter((player) => player !== this.mine()),
  );
  /** A full table needs the place of those who only watch. */
  protected readonly front = computed(() => this.mine() ?? this.others().at(SEATS - 1));
  private readonly places = linkedSignal<string[], (string | null)[]>({
    source: () => this.others().map(({ user_id }) => user_id),
    computation: (ids, before) =>
      seatsFor(before?.value ?? Array.from({ length: SEATS - 1 }, () => null), ids),
  });
  protected readonly seats = computed(() =>
    this.places().map((id) => this.others().find(({ user_id }) => user_id === id)),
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
        ? t().casino.waitsFor(players.filter((player) => this.isThinking(player)).length)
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

  private find(players: BlackjackPlayer[] | undefined): BlackjackPlayer | undefined {
    return players?.find(({ user_id }) => user_id === this.currentUser()?.id);
  }

  /** Shows the table, after the end of a round if there was one since the last time. */
  private async follow(table: Table): Promise<void> {
    if (this.isFollowing) return;
    const before = this.table;
    this.table = table;
    const last = table.last_round;
    let isPaid = this.find(before?.players)?.bet !== this.find(table.players)?.bet;
    if (!before) this.view.set(viewOf(table, false));
    else {
      this.isFollowing = true;
      if (last && last.id !== before.last_round?.id) {
        await this.show(endOf(last, table));
        this.showsLast = true;
        const mine = this.find(last.players);
        if (mine) {
          isPaid = true;
          this.finish(mine.won - mine.bet);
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

  private finish(gain: number): void {
    if (this.host.hidden || this.destroyRef.destroyed) return;
    const outcome = this.outcome().nativeElement;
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
