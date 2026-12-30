import { Component, computed, inject, input } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Icon } from '../../../shared/components/icon';
import { SavedValue } from '../../../shared/components/saved-value';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { Instance } from '../../../shared/miner-types';
import { injectKickGames } from '../../../shared/results';

const MAX_LENGTH = 100;
/** All of them are suggested while typing. */
const SHOWN_SUGGESTIONS = 6;
const ORDERS = ['ending_soonest', 'lowest_availability'] as const;

/** The games whose drops a Kick miner collects, in their order. Every change is saved at once. */
@Component({
  selector: 'app-kick-games',
  imports: [Button, Icon, SavedValue],
  host: { class: 'block' },
  template: `
    <h2 class="panel-title mb-3">{{ t().kick.games }}</h2>
    @if (games().length === 0) {
      <p class="mb-3 text-sm">{{ t().kick.allGames }}</p>
    } @else {
      <div class="segments mb-3 flex" role="group" [attr.aria-label]="t().kick.games">
        @for (skip of [false, true]; track skip) {
          <button
            type="button"
            class="flex-1"
            [attr.aria-pressed]="!!instance().skip_games === skip"
            [disabled]="saving()"
            (click)="list.update(instance().id, { skip_games: skip })"
          >
            {{ skip ? t().kick.allBut : t().kick.onlyThese }}
          </button>
        }
      </div>
      <p class="mb-2 text-xs text-muted">
        {{ instance().skip_games ? t().kick.allButHint : t().kick.onlyTheseHint }}
      </p>
      <ol class="mb-3 divide-y divide-line rounded-lg border border-line text-sm">
        @for (game of games(); track game) {
          <li class="flex items-center gap-2 pl-3">
            @if (!instance().skip_games) {
              <span class="w-4 shrink-0 text-muted tabular-nums">{{ $index + 1 }}</span>
            }
            <span class="min-w-0 flex-1 py-2 break-words">{{ game }}</span>
            @if (!$first && !instance().skip_games) {
              <app-button
                variant="ghost"
                [label]="t().twitch.moveToTop(game)"
                [disabled]="saving()"
                (click)="moveToTop(game)"
                ><app-icon name="to-top"
              /></app-button>
            }
            <app-button
              variant="ghost"
              [label]="t().twitch.remove(game)"
              [disabled]="saving()"
              (click)="list.removeEntry(instance(), 'games', game)"
              ><app-icon name="close"
            /></app-button>
          </li>
        }
      </ol>
    }
    <form class="flex gap-2" (submit)="$event.preventDefault(); add(field)">
      <input
        #field
        type="text"
        class="field min-w-0 flex-1"
        list="kick-games"
        autocomplete="off"
        [maxLength]="maxLength"
        [attr.aria-label]="instance().skip_games ? t().kick.skipGame : t().kick.addGame"
        [placeholder]="instance().skip_games ? t().kick.skipGame : t().kick.addGame"
      />
      <datalist id="kick-games">
        @for (game of suggestions(); track game) {
          <option [value]="game"></option>
        }
      </datalist>
      <app-button type="submit" variant="secondary" [disabled]="saving()">{{
        t().twitch.add
      }}</app-button>
    </form>
    @if (suggestions().length > 0) {
      <p id="kick-suggestions" class="mt-3 text-xs text-muted">{{ t().kick.suggestions }}</p>
      <ul class="mt-1.5 flex flex-wrap gap-1.5" aria-labelledby="kick-suggestions">
        @for (game of suggestions().slice(0, shown); track game) {
          <li>
            <button
              type="button"
              class="tag cursor-pointer hover:text-brand pointer-coarse:min-h-9"
              [disabled]="saving()"
              (click)="save([...games(), game])"
            >
              + {{ game }}
            </button>
          </li>
        }
      </ul>
    }
    @if (games().length === 0 || instance().skip_games) {
      <div class="mt-4">
        <label for="drops-order" class="field-label">{{ t().kick.order }}</label>
        <select
          #order
          id="drops-order"
          class="field"
          [savedValue]="instance().drops_order ?? 'ending_soonest'"
          [disabled]="saving()"
          (change)="saveOrder(order.value)"
        >
          @for (option of orders; track option) {
            <option [value]="option">{{ t().kick.orders[option] }}</option>
          }
        </select>
      </div>
    }
    <label class="mt-4 flex cursor-pointer items-center justify-between gap-3 text-sm">
      <span>
        {{ t().kick.dropsOnly }}
        <span class="block text-xs text-muted">{{ t().kick.dropsOnlyHint }}</span>
      </span>
      <input
        #dropsOnly
        type="checkbox"
        class="switch"
        role="switch"
        [savedValue]="instance().drops_only ?? false"
        [disabled]="saving()"
        (change)="list.update(instance().id, { drops_only: dropsOnly.checked })"
      />
    </label>
  `,
})
export class KickGames {
  protected readonly t = t;
  protected readonly orders = ORDERS;
  protected readonly shown = SHOWN_SUGGESTIONS;
  protected readonly maxLength = MAX_LENGTH;
  protected readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();
  protected readonly games = computed(() => this.instance().games);
  protected readonly saving = computed(() => this.list.isBusy(this.instance().id));
  private readonly known = injectKickGames(computed(() => this.instance().id));
  protected readonly suggestions = computed(() =>
    (this.known.value() ?? []).filter((game) => !this.games().includes(game)),
  );

  protected add(field: HTMLInputElement): void {
    const game = field.value.trim();
    if (!game || this.saving()) return;
    this.save([...this.games(), game]);
    field.value = '';
  }

  protected moveToTop(game: string): void {
    this.save([game, ...this.games().filter((other) => other !== game)]);
  }

  protected saveOrder(value: string): void {
    this.list.update(this.instance().id, { drops_order: value as (typeof ORDERS)[number] });
  }

  protected save(games: string[]): void {
    this.list.update(this.instance().id, { games });
  }
}
