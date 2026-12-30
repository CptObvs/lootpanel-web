import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { type AcidMine as Visit, CasinoService } from '../../../shared/casino.service';
import { Button } from '../../../shared/components/button';
import { Sprite } from '../../../shared/components/sprite';
import { locale, t } from '../../../shared/i18n/i18n';
import { lastingResource } from '../../../shared/lasting-resource';
import { trackLoading } from '../../../shared/loading';
import { ToastService } from '../../../shared/toast.service';
import { playSound } from '../sounds';
import { celebrate } from '../wins';

const CLOCK_MS = 10_000;

/** Stones with coins or acid. The way back for those who have lost everything. */
@Component({
  selector: 'app-acid-mine',
  imports: [Button, Sprite],
  host: { class: 'block' },
  template: `
    <div class="bg-canvas px-4 py-6 shadow-groove">
      @if (visit.value()?.stones?.length) {
        <div class="mx-auto grid max-w-sm grid-cols-4 gap-2">
          @for (coins of visit.value()!.stones; track $index) {
            @if (coins === null) {
              <button
                type="button"
                class="dig-closed grid aspect-square place-items-center rounded"
                [attr.aria-label]="t().casino.acid.stone($index + 1)"
                [attr.aria-disabled]="busy()"
                (click)="turn($index)"
              >
                <app-sprite class="size-10 sm:size-12" name="stone" />
              </button>
            } @else {
              <span
                class="grid aspect-square place-items-center content-center rounded text-sm font-bold tabular-nums"
                [class.opacity-40]="!turned().has($index)"
              >
                <app-sprite class="size-8" [name]="coins ? 'coin' : 'acid'" />
                @if (coins) {
                  {{ coins }}
                } @else {
                  <span class="sr-only">{{ t().casino.acid.acid }}</span>
                }
              </span>
            }
          }
        </div>
      } @else {
        <div
          class="mx-auto grid aspect-4/3 max-w-sm place-content-center justify-items-center gap-3 text-center"
        >
          <app-sprite class="size-16" name="acid" />
          <p class="text-sm text-muted">{{ t().casino.acid.rules }}</p>
        </div>
      }
    </div>
    <div
      #outcome
      class="flex h-16 items-center justify-center px-4 text-center text-sm"
      role="status"
    >
      @if (visit.value(); as visit) {
        @if (!visit.over) {
          <span class="text-muted">{{ t().casino.acid.risk }}</span>
        } @else if (visit.stones.length > 0) {
          <span class="text-base font-bold" [class.text-good]="!visit.burned">{{
            visit.burned ? t().casino.acid.burned(visit.loot) : t().casino.acid.escaped(visit.loot)
          }}</span>
        }
      }
    </div>
    <div class="flex min-h-19 flex-wrap items-center justify-end gap-3 border-t border-line p-4">
      @if (visit.value(); as visit) {
        @if (!visit.over) {
          <app-button [disabled]="busy()" (click)="play(casino.leaveAcidMine())">{{
            t().casino.acid.leave(visit.loot)
          }}</app-button>
        } @else {
          @if (coins() >= visit.limit) {
            <p class="mr-auto text-sm text-muted">{{ t().casino.acid.onlyBroke(visit.limit) }}</p>
          } @else if (opensAt(); as time) {
            <p class="mr-auto text-sm text-muted">{{ t().casino.acid.opensAt(time) }}</p>
          }
          <app-button
            [disabled]="coins() >= visit.limit || !!opensAt()"
            [loading]="busy()"
            (click)="play(casino.enterAcidMine())"
            >{{ t().casino.acid.enter }}</app-button
          >
        }
      } @else if (visit.error()) {
        <p class="text-sm text-bad" role="alert">{{ visit.error() }}</p>
      }
    </div>
  `,
})
export class AcidMine {
  protected readonly t = t;
  protected readonly casino = inject(CasinoService);
  private readonly toast = inject(ToastService);
  private readonly injector = inject(Injector);
  readonly coins = input.required<number>();
  /** The balance has changed. */
  readonly changed = output();
  readonly won = output<Element>();

  private readonly outcome = viewChild.required<ElementRef<HTMLElement>>('outcome');
  protected readonly visit = lastingResource({ loader: () => this.casino.acidMine() });
  protected readonly busy = signal(false);
  /** Those of the user, once all are open. Null if that is not known after a reload. */
  private readonly own = signal<number[] | null>(null);
  protected readonly turned = computed(
    () => new Set(this.own() ?? this.visit.value()?.stones.map((_, stone) => stone)),
  );
  private readonly now = signal(Date.now());
  /** Empty if the user can go in now. */
  protected readonly opensAt = computed(() => {
    const time = this.visit.value()?.opens_at;
    if (!time || Date.parse(time) <= this.now()) return '';
    return new Date(time).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  });

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), CLOCK_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected turn(stone: number): void {
    if (this.busy()) return;
    this.play(this.casino.turnStone(stone), stone);
  }

  protected play(move: Promise<Visit>, stone?: number): void {
    const open = (this.visit.value()?.stones ?? []).flatMap((coins, i) =>
      coins === null ? [] : i,
    );
    trackLoading(this.busy, move).then(
      (visit) => {
        // In the end all are open.
        this.own.set(visit.over ? [...open, ...(stone === undefined ? [] : [stone])] : null);
        this.visit.set(visit);
        this.now.set(Date.now());
        if (!visit.over) playSound('card');
        else afterNextRender(() => this.finish(visit), { injector: this.injector });
      },
      (error: Error) => {
        this.toast.showError(error);
        this.visit.reload();
      },
    );
  }

  private finish({ burned, loot }: Visit): void {
    const outcome = this.outcome().nativeElement;
    celebrate(burned ? -1 : loot, outcome);
    this.won.emit(outcome);
    this.changed.emit();
  }
}
