import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  CasinoService,
  type RouletteBet,
  type RouletteField,
} from '../../../shared/casino.service';
import { Button } from '../../../shared/components/button';
import { burst } from '../../../shared/effects';
import { t } from '../../../shared/i18n/i18n';
import { formatNumber, sum } from '../../../shared/numbers';
import { ToastService } from '../../../shared/toast.service';
import { amountOn, colorOf, place, WHEEL } from '../roulette';
import { ChipChoice } from './chip-choice';

/** The wheel rolls by as a band: some turns before the result, and one more to look at. */
const TURNS = 4;
const STOPS_IN = 2;
const SPIN_MS = 3_200;
const TILE_REM = 3;

const NUMBERS = Array.from({ length: 36 }, (_, index) => index + 1);
const DOZENS = [1, 2, 3];
const HALVES: RouletteField[] = ['low', 'even', 'red', 'black', 'odd', 'high'];

/** Bets stay on the table, so another spin is one click. */
@Component({
  selector: 'app-roulette-table',
  imports: [Button, ChipChoice],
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
            class="roulette grid h-12 w-12 shrink-0 place-items-center font-pixel text-lg"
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
    <p
      #outcome
      class="flex min-h-12 items-center justify-center gap-2 px-4 text-sm font-semibold"
      role="status"
    >
      @if (result(); as result) {
        <span
          >{{ result.number }}
          {{ result.number === 0 ? '' : t().casino.fields[colorOf(result.number)] }}</span
        >
        <span [class]="result.won > 0 ? 'text-good' : 'text-muted'">{{
          result.won > 0 ? t().casino.won(formatNumber(result.won)) : t().casino.nothing
        }}</span>
      } @else {
        <span class="font-normal text-muted">{{
          busy() ? t().casino.rolling : t().casino.placeBets
        }}</span>
      }
    </p>

    <div
      class="mx-auto max-w-3xl space-y-1.5 px-4 pb-4"
      role="group"
      [attr.aria-label]="t().casino.table"
    >
      <div class="flex gap-1.5 max-sm:flex-col">
        <button
          type="button"
          class="roulette roulette-green roulette-field sm:w-12"
          [disabled]="busy()"
          [attr.aria-label]="label('0', 'number', 0)"
          (click)="bet('number', 0)"
        >
          0
          @if (on('number', 0); as amount) {
            <span class="roulette-chip">{{ amount }}</span>
          }
        </button>
        <div
          class="grid flex-1 grid-cols-6 gap-1.5 sm:grid-flow-col sm:grid-cols-none sm:grid-rows-3"
        >
          @for (field of numbers; track field) {
            <button
              type="button"
              class="roulette roulette-field"
              [class]="'roulette-' + colorOf(field)"
              [disabled]="busy()"
              [attr.aria-label]="label('' + field, 'number', field)"
              (click)="bet('number', field)"
            >
              {{ field }}
              @if (on('number', field); as amount) {
                <span class="roulette-chip">{{ amount }}</span>
              }
            </button>
          }
        </div>
      </div>
      <div class="grid grid-cols-3 gap-1.5 sm:ml-13.5">
        @for (dozen of dozens; track dozen) {
          <button
            type="button"
            class="dig-closed roulette-field"
            [disabled]="busy()"
            [attr.aria-label]="label(t().casino.dozen(dozen), 'dozen', dozen)"
            (click)="bet('dozen', dozen)"
          >
            {{ t().casino.dozen(dozen) }}
            @if (on('dozen', dozen); as amount) {
              <span class="roulette-chip">{{ amount }}</span>
            }
          </button>
        }
      </div>
      <div class="grid grid-cols-3 gap-1.5 sm:ml-13.5 sm:grid-cols-6">
        @for (field of halves; track field) {
          <button
            type="button"
            class="roulette-field"
            [class]="
              field === 'red' || field === 'black' ? 'roulette roulette-' + field : 'dig-closed'
            "
            [disabled]="busy()"
            [attr.aria-label]="label(t().casino.fields[field], field, null)"
            (click)="bet(field, null)"
          >
            {{ t().casino.fields[field] }}
            @if (on(field, null); as amount) {
              <span class="roulette-chip">{{ amount }}</span>
            }
          </button>
        }
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-3 border-t border-line p-4">
      <app-chip-choice class="mr-auto" [(value)]="chip" />
      <app-button variant="ghost" [disabled]="stake() === 0 || busy()" (click)="clear()">{{
        t().casino.clear
      }}</app-button>
      <app-button
        [disabled]="stake() === 0 || stake() > coins()"
        [loading]="busy()"
        (click)="spin()"
        >{{ stake() > 0 ? t().casino.spinFor(formatNumber(stake())) : t().casino.spin }}</app-button
      >
      @if (stake() > coins()) {
        <p class="w-full text-right text-xs text-bad" role="alert">{{ t().casino.tooFew }}</p>
      }
    </div>
  `,
})
export class RouletteTable {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly colorOf = colorOf;
  protected readonly numbers = NUMBERS;
  protected readonly dozens = DOZENS;
  protected readonly halves = HALVES;
  protected readonly tiles = Array.from({ length: TURNS }, () => WHEEL).flat();
  private readonly casino = inject(CasinoService);
  private readonly toast = inject(ToastService);
  readonly coins = input.required<number>();
  /** The new balance, once the wheel has stopped. */
  readonly played = output<number>();
  /** The balance may no longer be right. */
  readonly failed = output();

  protected readonly chip = signal(5);
  protected readonly bets = signal<RouletteBet[]>([]);
  protected readonly stake = computed(() => sum(this.bets().map(({ amount }) => amount)));
  protected readonly busy = signal(false);
  protected readonly number = signal(0);
  protected readonly result = signal<{ number: number; won: number } | null>(null);
  private readonly band = viewChild.required<ElementRef<HTMLElement>>('band');
  private readonly outcome = viewChild.required<ElementRef<HTMLElement>>('outcome');

  protected on(field: RouletteField, pick: number | null): number {
    return amountOn(this.bets(), field, pick);
  }

  protected label(name: string, field: RouletteField, pick: number | null): string {
    const amount = this.on(field, pick);
    return amount > 0 ? `${name}, ${t().casino.placed(amount)}` : name;
  }

  protected bet(field: RouletteField, pick: number | null): void {
    this.result.set(null);
    this.bets.update((bets) => place(bets, field, pick, this.chip()));
  }

  protected clear(): void {
    this.bets.set([]);
  }

  protected position(number: number, turn = STOPS_IN): string {
    const tile = turn * WHEEL.length + WHEEL.indexOf(number);
    return `translateX(${-(tile + 0.5) * TILE_REM}rem)`;
  }

  protected async spin(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.result.set(null);
    try {
      const { number, won, coins } = await this.casino.spin(this.bets());
      await this.roll(this.number(), number);
      this.number.set(number);
      this.result.set({ number, won });
      this.played.emit(coins);
      if (won > this.stake()) burst(this.outcome().nativeElement);
    } catch (error) {
      this.toast.showError(error as Error);
      this.failed.emit();
    } finally {
      this.busy.set(false);
    }
  }

  private async roll(from: number, to: number): Promise<void> {
    const band = this.band().nativeElement;
    // Tests have no animations.
    if (!band.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const keyframes = [{ transform: this.position(from, 0) }, { transform: this.position(to) }];
    // Rejects when the user leaves the page meanwhile.
    await band
      .animate(keyframes, { duration: SPIN_MS, easing: 'cubic-bezier(0.1, 0.7, 0.1, 1)' })
      .finished.catch(() => undefined);
  }
}
