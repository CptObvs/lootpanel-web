import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Icon } from '../../../shared/components/icon';
import { Sprite } from '../../../shared/components/sprite';
import { burst } from '../../../shared/effects';
import { t } from '../../../shared/i18n/i18n';
import { InstancesService } from '../../../shared/instances.service';
import { lastingResource } from '../../../shared/lasting-resource';
import { trackLoading } from '../../../shared/loading';
import { pollWhileVisible } from '../../../shared/polling';
import type { SpriteName } from '../../../shared/sprites';
import { ToastService } from '../../../shared/toast.service';

/** Their order is the code's digits. */
const SYMBOLS: SpriteName[] = ['coin', 'parachute', 'handheld', 'cards', 'heart', 'ticket'];
const LENGTH = 4;
const GUESSES = 7;
/** The next day has a new lock. */
const REFRESH_MS = 300_000;

/** Once a day, everyone guesses the same code. The keys 1 to 6 work, too. */
@Component({
  selector: 'app-daily-lock',
  imports: [Button, Icon, Sprite],
  host: { class: 'panel block', '(keydown)': 'type($event)' },
  template: `
    <div class="flex items-baseline justify-between gap-3 p-4 pb-0">
      <h2 class="panel-title">{{ t().play.lock }}</h2>
      @if (lock.value(); as today) {
        <span class="text-xs text-muted tabular-nums"
          >{{ today.guesses.length }} / {{ guesses }}</span
        >
      }
    </div>
    <p class="px-4 text-sm text-muted">{{ t().play.lockRules }}</p>
    @if (lock.value(); as today) {
      <ol class="mx-auto max-w-xs space-y-1.5 px-4 py-4">
        @for (guess of today.guesses; track $index) {
          <li class="flex items-center justify-between gap-3">
            <span class="flex gap-1.5">
              @for (digit of guess.guess; track $index) {
                <span class="grid size-10 place-items-center rounded bg-canvas shadow-groove"
                  ><app-sprite class="size-7" [name]="symbols[+digit]" /><span class="sr-only">{{
                    t().play.symbols[+digit]
                  }}</span></span
                >
              }
            </span>
            <span
              class="flex w-16 flex-wrap gap-1"
              [title]="t().play.hint(guess.placed, guess.misplaced)"
            >
              @for (mark of marks(guess.placed, guess.misplaced); track $index) {
                <i
                  class="size-3 rounded-full"
                  [class]="mark === 'placed' ? 'bg-good' : 'border-2 border-warn'"
                ></i>
              }
              <span class="sr-only">{{ t().play.hint(guess.placed, guess.misplaced) }}</span>
            </span>
          </li>
        }
        @if (today.status === 'playing') {
          <li class="flex items-center justify-between gap-3">
            <span class="flex gap-1.5" role="status">
              @for (slot of slots; track slot) {
                <span
                  class="grid size-10 place-items-center rounded border border-line-strong"
                  [class.border-dashed]="guess()[slot] === undefined"
                >
                  @if (guess()[slot]; as digit) {
                    <app-sprite class="size-7" [name]="symbols[+digit]" />
                    <span class="sr-only">{{ t().play.symbols[+digit] }}</span>
                  }
                </span>
              }
            </span>
            <app-button
              variant="ghost"
              [label]="t().play.remove"
              [disabled]="!guess() || busy()"
              (click)="remove()"
              ><app-icon name="close"
            /></app-button>
          </li>
        }
      </ol>
      @if (today.status === 'playing') {
        <div class="mx-auto max-w-xs px-4 pb-4">
          <div class="grid grid-cols-6 gap-1.5" role="group" [attr.aria-label]="t().play.palette">
            @for (symbol of symbols; track symbol) {
              <button
                type="button"
                class="dig-closed grid aspect-square place-items-center rounded aria-disabled:opacity-50"
                [attr.aria-label]="t().play.symbols[$index]"
                [title]="t().play.symbols[$index] + ' (' + ($index + 1) + ')'"
                [attr.aria-disabled]="guess().length === length || busy()"
                (click)="add($index)"
              >
                <app-sprite class="size-3/4" [name]="symbol" />
              </button>
            }
          </div>
          <app-button
            class="mt-3"
            [fullWidth]="true"
            [disabled]="guess().length < length"
            [loading]="busy()"
            (click)="submit(today.day)"
            >{{ t().play.tryLock }}</app-button
          >
          <p class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <span class="flex items-center gap-1.5"
              ><i class="size-3 rounded-full bg-good"></i>{{ t().play.placed }}</span
            >
            <span class="flex items-center gap-1.5"
              ><i class="size-3 rounded-full border-2 border-warn"></i
              >{{ t().play.misplaced }}</span
            >
          </p>
        </div>
      } @else {
        <div class="border-t border-line p-4 text-sm">
          <div role="status">
            <p #outcome class="font-semibold" tabindex="-1">
              {{
                today.status === 'solved' ? t().play.solved(today.guesses.length) : t().play.failed
              }}
            </p>
            @if (today.status === 'failed' && today.code; as code) {
              <p class="mt-2 flex gap-1.5">
                @for (digit of code; track $index) {
                  <app-sprite class="size-7" [name]="symbols[+digit]" />
                  <span class="sr-only">{{ t().play.symbols[+digit] }}</span>
                }
              </p>
            }
          </div>
          <p class="text-xs text-muted">{{ t().play.tomorrow }}</p>
          @if (today.others.length > 0) {
            <ul class="mt-3 space-y-1">
              @for (other of today.others; track other.username) {
                <li class="flex justify-between gap-3">
                  <span class="min-w-0 truncate">{{ other.username }}</span>
                  <span class="shrink-0 text-muted tabular-nums">{{
                    other.guesses === null ? t().play.notSolved : t().play.tries(other.guesses)
                  }}</span>
                </li>
              }
            </ul>
          }
        </div>
      }
    } @else if (lock.error()) {
      <p class="p-4 text-sm text-bad" role="alert">{{ lock.error() }}</p>
    }
  `,
})
export class DailyLock {
  protected readonly t = t;
  /** It gives coins. */
  readonly solved = output();
  protected readonly symbols = SYMBOLS;
  protected readonly length = LENGTH;
  protected readonly guesses = GUESSES;
  protected readonly slots = Array.from({ length: LENGTH }, (_, index) => index);
  private readonly api = inject(InstancesService);
  private readonly injector = inject(Injector);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly toast = inject(ToastService);
  protected readonly lock = lastingResource({ loader: () => this.api.lock() });
  /** Digits, from 0. */
  protected readonly guess = signal('');
  protected readonly busy = signal(false);
  private readonly outcome = viewChild<ElementRef<HTMLElement>>('outcome');
  private readonly isPlaying = computed(() => this.lock.value()?.status === 'playing');

  constructor() {
    pollWhileVisible(this.lock, REFRESH_MS);
  }

  protected marks(placed: number, misplaced: number): ('placed' | 'misplaced')[] {
    return [
      ...Array<'placed'>(placed).fill('placed'),
      ...Array<'misplaced'>(misplaced).fill('misplaced'),
    ];
  }

  protected type({ key, ctrlKey, metaKey, altKey }: KeyboardEvent): void {
    if (ctrlKey || metaKey || altKey) return;
    if (key === 'Backspace') this.remove();
    else if (/^[1-6]$/.test(key)) this.add(+key - 1);
  }

  protected add(digit: number): void {
    if (this.isPlaying() && !this.busy() && this.guess().length < LENGTH) {
      this.guess.update((guess) => guess + digit);
    }
  }

  protected remove(): void {
    if (!this.busy()) this.guess.update((guess) => guess.slice(0, -1));
  }

  /** The button of the guess is off again, so the focus moves on. */
  private showResult(status: string): void {
    const outcome = this.outcome()?.nativeElement;
    (outcome ?? this.element.querySelector<HTMLElement>('[role=group] button'))?.focus();
    if (status !== 'solved') return;
    burst(outcome);
    this.solved.emit();
  }

  protected submit(day: string): void {
    if (this.guess().length < LENGTH || this.busy()) return;
    trackLoading(this.busy, this.api.guessLock(day, this.guess()))
      .then((today) => {
        this.guess.set('');
        this.lock.set(today);
        afterNextRender(() => this.showResult(today.status), { injector: this.injector });
      }, this.toast.showError)
      .finally(() => this.lock.reload());
  }
}
