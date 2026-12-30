import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
} from '@angular/core';
import { type BlackjackRound, CasinoService } from '../../../shared/casino.service';
import { Button } from '../../../shared/components/button';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import { trackLoading } from '../../../shared/loading';
import { formatNumber } from '../../../shared/numbers';
import { ToastService } from '../../../shared/toast.service';
import { ChipChoice } from './chip-choice';
import { PlayingCard } from './playing-card';

/** One round after the other against the dealer. An open round is still there after a reload. */
@Component({
  selector: 'app-blackjack-table',
  imports: [Button, ChipChoice, PlayingCard, Sprite],
  host: { class: 'block' },
  template: `
    @if (round(); as round) {
      <div class="space-y-6 bg-canvas px-4 py-6 shadow-groove">
        @for (hand of hands(); track hand.name) {
          <section [attr.aria-label]="hand.name">
            <h3 class="mb-2 flex items-baseline justify-center gap-2 text-sm font-semibold">
              {{ hand.name }}
              <span class="tag text-ink tabular-nums">{{ hand.total }}</span>
            </h3>
            <div class="flex min-h-24 flex-wrap justify-center gap-2">
              @for (card of hand.cards; track $index) {
                <app-playing-card [card]="card" />
              }
            </div>
          </section>
        }
      </div>
      <p class="flex min-h-12 items-center justify-center gap-2 px-4 text-sm" role="status">
        @if (round.result; as result) {
          <span class="font-semibold" [class]="colors[result]">{{
            t().casino.results[result]
          }}</span>
          @if (round.won > 0) {
            <span class="text-muted">{{ t().casino.won(formatNumber(round.won)) }}</span>
          }
        } @else {
          <span class="text-muted">{{ t().casino.yourBet(formatNumber(round.bet)) }}</span>
          <span class="sr-only">{{ t().casino.yourTotal(round.player_total) }}</span>
        }
      </p>
    } @else {
      <div class="grid justify-items-center gap-3 bg-canvas px-4 py-10 text-center shadow-groove">
        <app-sprite class="size-16" name="cards" />
        <p class="max-w-sm text-sm text-muted">{{ t().casino.blackjackRules }}</p>
      </div>
    }
    <div class="flex flex-wrap items-center gap-3 border-t border-line p-4">
      @if (isOpen()) {
        <app-button
          variant="ghost"
          class="mr-auto"
          [disabled]="!round()!.can_double || round()!.bet > coins() || busy()"
          (click)="play(casino.move('double'))"
          >{{ t().casino.double }}</app-button
        >
        <app-button variant="secondary" [disabled]="busy()" (click)="play(casino.move('stand'))">{{
          t().casino.stand
        }}</app-button>
        <app-button [disabled]="busy()" (click)="play(casino.move('hit'))">{{
          t().casino.hit
        }}</app-button>
      } @else {
        <app-chip-choice class="mr-auto" [(value)]="chip" />
        <app-button
          [disabled]="chip() > coins()"
          [loading]="busy()"
          (click)="play(casino.deal(chip()))"
          >{{ t().casino.deal }}</app-button
        >
        @if (chip() > coins()) {
          <p class="w-full text-right text-xs text-bad" role="alert">{{ t().casino.tooFew }}</p>
        }
      }
    </div>
  `,
})
export class BlackjackTable {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly colors = {
    blackjack: 'text-good',
    won: 'text-good',
    draw: '',
    lost: 'text-muted',
  };
  protected readonly casino = inject(CasinoService);
  private readonly toast = inject(ToastService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  readonly coins = input.required<number>();
  readonly round = input.required<BlackjackRound | null>();
  readonly played = output<BlackjackRound>();
  /** The table may no longer show what the server knows. */
  readonly failed = output();

  protected readonly chip = signal(5);
  protected readonly busy = signal(false);
  protected readonly isOpen = computed(() => this.round()?.result === null);
  protected readonly hands = computed(() => {
    const round = this.round();
    if (!round) return [];
    const hidden = round.result === null ? [null] : [];
    return [
      {
        name: t().casino.dealer,
        cards: [...round.dealer, ...hidden],
        total: round.dealer_total,
      },
      { name: t().casino.you, cards: round.player, total: round.player_total },
    ];
  });

  protected play(move: Promise<BlackjackRound>): void {
    trackLoading(this.busy, move)
      .then(
        (round) => this.played.emit(round),
        (error: Error) => {
          this.toast.showError(error);
          this.failed.emit();
        },
      )
      // The buttons change with the round, so the keyboard would lose its place.
      .finally(() => afterNextRender(() => this.focusMainButton(), { injector: this.injector }));
  }

  private focusMainButton(): void {
    const buttons = this.host.nativeElement.querySelectorAll('app-button button');
    (buttons.item(buttons.length - 1) as HTMLButtonElement | null)?.focus({ preventScroll: true });
  }
}
