import { Component, computed, input, linkedSignal, output, untracked } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Glyph } from '../../../shared/components/glyph';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import type { Duel } from '../../../shared/instances.service';
import { sum } from '../../../shared/numbers';

const BOTS = 10;

/** Five chests and ten bots to send there. Shows both sides once both have sent them. */
@Component({
  selector: 'app-heist-board',
  imports: [Button, Glyph, Sprite],
  host: { class: 'block' },
  template: `
    <ul class="divide-y divide-line rounded-lg border border-line text-sm">
      @for (value of heist().values; track $index) {
        <li class="flex min-h-14 items-center gap-3 px-3 py-1.5">
          <app-sprite name="chest" class="size-8 shrink-0" />
          <span class="w-16 shrink-0 font-semibold tabular-nums">{{ t().play.worth(value) }}</span>
          @if (heist().theirs; as theirs) {
            <span class="ml-auto flex items-center gap-3 text-base font-semibold tabular-nums">
              <span
                [class]="heist().mine![$index] > theirs[$index] ? 'text-brand' : 'text-muted'"
                >{{ heist().mine![$index] }}</span
              >
              <span class="text-xs text-muted">:</span>
              <span [class]="theirs[$index] > heist().mine![$index] ? '' : 'text-muted'">{{
                theirs[$index]
              }}</span>
            </span>
            <span class="w-20 shrink-0 truncate text-right text-xs text-muted">{{
              winner(heist().mine![$index], theirs[$index])
            }}</span>
          } @else if (canChoose()) {
            <span class="ml-auto flex items-center gap-1">
              <button
                type="button"
                class="button button-ghost button-icon aria-disabled:opacity-50"
                [attr.aria-label]="t().play.fewer(value)"
                [attr.aria-disabled]="busy() || bots()[$index] === 0"
                (click)="change($index, -1)"
              >
                <span aria-hidden="true" class="text-lg">−</span>
              </button>
              <output class="w-6 text-center text-base font-semibold tabular-nums">{{
                bots()[$index]
              }}</output>
              <button
                type="button"
                class="button button-ghost button-icon aria-disabled:opacity-50"
                [attr.aria-label]="t().play.more(value)"
                [attr.aria-disabled]="busy() || left() === 0"
                (click)="change($index, 1)"
              >
                <span aria-hidden="true" class="text-lg">+</span>
              </button>
            </span>
          } @else {
            <span class="ml-auto text-base font-semibold tabular-nums">{{
              heist().mine?.[$index]
            }}</span>
          }
        </li>
      }
    </ul>
    @if (canChoose()) {
      <div class="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p class="flex items-center gap-1 text-sm" role="status">
          @for (bot of slots; track bot) {
            <app-glyph
              name="bot"
              class="size-4"
              [class]="bot < left() ? 'text-brand' : 'text-line-strong/40'"
            />
          }
          <span class="sr-only">{{ t().play.botsLeft(left()) }}</span>
        </p>
        <app-button [disabled]="left() > 0" [loading]="busy()" (click)="send.emit(bots())">{{
          t().play.send
        }}</app-button>
      </div>
    }
    @if (heist().earlier.length > 0 && !heist().theirs) {
      <div class="mt-4 text-xs text-muted">
        <p>{{ t().play.earlier(duel().opponent.username) }}</p>
        @for (game of heist().earlier; track $index) {
          <p class="mt-1 flex gap-3 tabular-nums">
            @for (row of byValue(game); track row.value) {
              <span
                >{{ t().play.worth(row.value) }}: <b class="text-ink">{{ row.bots }}</b></span
              >
            }
          </p>
        }
      </div>
    }
  `,
})
export class HeistBoard {
  protected readonly t = t;
  protected readonly slots = Array.from({ length: BOTS }, (_, index) => index);
  readonly duel = input.required<Duel>();
  readonly busy = input(false);
  readonly send = output<number[]>();
  protected readonly heist = computed(() => this.duel().heist!);
  protected readonly canChoose = computed(() => this.duel().my_turn);
  /** Kept while the duel is loaded again. */
  protected readonly bots = linkedSignal<string, number[]>({
    source: () => this.duel().id,
    computation: () => untracked(this.heist).values.map(() => 0),
  });
  protected readonly left = computed(() => BOTS - sum(this.bots()));

  protected change(chest: number, by: number): void {
    if (this.busy() || this.bots()[chest] + by < 0 || this.left() - by < 0) return;
    this.bots.update((bots) => bots.map((count, index) => (index === chest ? count + by : count)));
  }

  protected winner(mine: number, theirs: number): string {
    if (mine === theirs) return t().play.nobody;
    return mine > theirs ? t().community.you : this.duel().opponent.username;
  }

  protected byValue({ values, bots }: { values: number[]; bots: number[] }) {
    return values
      .map((value, index) => ({ value, bots: bots[index] }))
      .sort((a, b) => a.value - b.value);
  }
}
