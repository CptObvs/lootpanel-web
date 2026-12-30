import { Component, computed, inject, input, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { GameCover } from '../../../shared/components/game-cover';
import { Icon } from '../../../shared/components/icon';
import { SavedValue } from '../../../shared/components/saved-value';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { Instance, SteamGame } from '../../../shared/miner-types';
import { injectSteamGames } from '../../../shared/results';
import { isWanted, takesNewGames, toChoice } from '../../../shared/steam-choice';

const INITIAL_COUNT = 10;

/** The games with trading cards. The user can switch each one on and off, which works at once. */
@Component({
  selector: 'app-steam-games',
  imports: [Button, GameCover, Icon, SavedValue],
  host: { class: 'block' },
  template: `
    @if (known.error()) {
      <p class="mb-3 text-sm text-bad" role="alert">{{ known.error() }}</p>
    }
    @if (all().length > 0) {
      <section class="panel overflow-hidden">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
          <h2 class="panel-title mr-auto">{{ t().steam.games }}</h2>
          @if (all().length > initialCount) {
            <input
              #field
              type="search"
              class="field w-auto min-w-32 flex-1 sm:max-w-48"
              [placeholder]="t().games.search"
              [attr.aria-label]="t().games.search"
              [value]="text()"
              (input)="text.set(field.value)"
            />
          }
          @if (open().length > 1 && !text()) {
            <div class="flex gap-2">
              <app-button
                variant="ghost"
                [disabled]="saving() || !open().some(isOff)"
                (click)="save(all())"
                >{{ t().steam.allOn }}</app-button
              >
              <app-button
                variant="ghost"
                [disabled]="saving() || !open().some(isOn)"
                (click)="save([])"
                >{{ t().steam.allOff }}</app-button
              >
            </div>
          }
        </div>
        <ul class="divide-y divide-line border-t border-line text-sm">
          @for (game of visible(); track game.app_id) {
            <li>
              <label
                class="flex min-h-12 items-center gap-3 px-4 py-1.5"
                [class.cursor-pointer]="game.cards_left > 0"
              >
                <app-game-cover
                  class="w-16 shrink-0"
                  [class.opacity-50]="game.cards_left > 0 && isOff(game)"
                  [game]="{ store: 'steam', cover_url: game.cover }"
                />
                <span class="min-w-0 flex-1">
                  <span class="block truncate font-medium" [title]="game.name">{{
                    game.name
                  }}</span>
                  <span class="block text-xs text-muted tabular-nums">
                    @if (isFarming(game)) {
                      <span class="font-semibold text-good">{{ t().steam.running }}</span>,
                    }
                    {{ t().steam.cards(game.cards_left, game.cards_collected) }}
                  </span>
                  <span class="mt-1 flex flex-wrap gap-0.5" aria-hidden="true">
                    @for (isCollected of pips(game); track $index) {
                      <i
                        class="h-2.5 w-2 rounded-[2px] border border-brand"
                        [class.bg-brand]="isCollected"
                      ></i>
                    }
                  </span>
                </span>
                @if (game.cards_left > 0) {
                  <input
                    #box
                    type="checkbox"
                    class="switch"
                    role="switch"
                    [savedValue]="isOn(game)"
                    [disabled]="saving()"
                    (change)="toggle(game, box.checked)"
                  />
                } @else {
                  <app-icon name="check" class="mr-2 text-good" />
                }
              </label>
            </li>
          } @empty {
            <li class="p-4 text-muted">{{ t().games.noMatch }}</li>
          }
        </ul>
        @if (visible().length < found().length) {
          <div class="border-t border-line p-3">
            <app-button variant="ghost" (click)="showsAll.set(true)">{{
              t().games.showAll(found().length)
            }}</app-button>
          </div>
        }
        <label
          class="flex cursor-pointer items-center justify-between gap-4 border-t border-line px-4 py-3 text-sm"
        >
          {{ t().steam.newGames }}
          <input
            #newGames
            type="checkbox"
            class="switch"
            role="switch"
            [savedValue]="takesNew()"
            [disabled]="saving()"
            (change)="save(wanted(), newGames.checked)"
          />
        </label>
      </section>
    } @else if (known.value()) {
      <p class="text-sm text-muted">{{ t().steam.noGames }}</p>
    }
  `,
})
export class SteamGames {
  protected readonly t = t;
  protected readonly initialCount = INITIAL_COUNT;
  private readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();
  protected readonly known = injectSteamGames(computed(() => this.instance().id));
  protected readonly saving = computed(() => this.list.isBusy(this.instance().id));
  protected readonly text = signal('');
  protected readonly showsAll = signal(false);

  /** Finished games come last. Being off does not matter, so that nothing jumps away from a click. */
  protected readonly all = computed(() => {
    const rank = (game: SteamGame) => (this.isFarming(game) ? 0 : game.cards_left === 0 ? 2 : 1);
    return [...(this.known.value() ?? [])].sort(
      (a, b) => rank(a) - rank(b) || b.cards_left - a.cards_left || a.name.localeCompare(b.name),
    );
  });
  protected readonly open = computed(() => this.all().filter(({ cards_left }) => cards_left > 0));
  protected readonly wanted = computed(() => this.all().filter(this.isOn));
  protected readonly takesNew = computed(() => takesNewGames(this.instance()));
  protected readonly found = computed(() => {
    const text = this.text().trim().toLowerCase();
    return this.all().filter(({ name }) => name.toLowerCase().includes(text));
  });
  protected readonly visible = computed(() =>
    this.showsAll() ? this.found() : this.found().slice(0, INITIAL_COUNT),
  );

  protected readonly isOn = (game: SteamGame) => isWanted(this.instance(), game);
  protected readonly isOff = (game: SteamGame) => !this.isOn(game);

  /** One for each card, the collected ones first. */
  protected pips({ cards_left, cards_collected }: SteamGame): boolean[] {
    return Array.from({ length: cards_left + cards_collected }, (_, i) => i < cards_collected);
  }

  protected isFarming({ name }: SteamGame): boolean {
    const state = this.instance().steam_state;
    return !!state && !state.paused && !state.account_in_use && state.farming.includes(name);
  }

  protected toggle(game: SteamGame, isOn: boolean): void {
    const others = this.wanted().filter((other) => other !== game);
    this.save(isOn ? [...others, game] : others);
  }

  protected save(wanted: SteamGame[], newOnes = this.takesNew()): void {
    this.list.update(this.instance().id, toChoice(wanted, this.all(), newOnes));
  }
}
