import { Component, computed, inject, input, signal } from '@angular/core';
import { t } from '../i18n/i18n';
import { type Giveaway, InstancesService } from '../instances.service';
import { lastingResource } from '../lasting-resource';
import type { FoundGame, GameStore } from '../miner-types';
import { daysUntil, formatDay } from '../periods';
import { pollWhileVisible } from '../polling';
import { storeName } from '../stores';
import { Button } from './button';
import { FoldedPanel } from './folded-panel';
import { Icon } from './icon';

const REFRESH_MS = 30 * 60_000;
const INITIAL_COUNT = 10;
const KINDS: Giveaway['kind'][] = ['game', 'extra'];

/** After all days. */
const UNKNOWN_END = '9999';

/** Stores write the same title in different ways. */
const simplified = (title: string): string => title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** What all stores give away now, also where no bot goes. Hidden while nobody knows. */
@Component({
  selector: 'app-giveaway-list',
  imports: [Button, FoldedPanel, Icon],
  host: { class: 'block empty:hidden' },
  template: `
    @if (all().length > 0) {
      <app-folded-panel [title]="t().giveaways.title" [note]="all().length">
        <div class="border-t border-line px-4 py-3">
          <div class="segments w-fit" role="group" [attr.aria-label]="t().games.filter">
            @for (option of kinds; track option) {
              <button
                type="button"
                class="gap-1.5"
                [attr.aria-pressed]="kind() === option"
                [disabled]="!count(option)"
                (click)="choose(option)"
              >
                {{ t().giveaways.kinds[option] }}
                <span class="font-normal tabular-nums">{{ count(option) }}</span>
              </button>
            }
          </div>
        </div>
        <ul class="divide-y divide-line border-t border-line">
          @for (game of visible(); track game.url) {
            <li>
              <a
                [href]="game.url"
                target="_blank"
                rel="noopener"
                class="flex min-h-11 items-center gap-3 px-4 py-2.5 hover:bg-raised"
              >
                <span class="min-w-0 flex-1">
                  <span class="block font-medium break-words">{{ game.title }}</span>
                  @if (ownedAt(game); as store) {
                    <span class="flex items-center gap-1 text-xs text-good">
                      <app-icon name="check" />{{ t().giveaways.ownedAt(storeName(store)) }}
                    </span>
                  } @else {
                    <span class="block text-xs text-muted">{{ game.platforms.join(', ') }}</span>
                  }
                </span>
                <span class="shrink-0 text-right text-xs text-muted tabular-nums">
                  @if (game.worth) {
                    <s class="block">{{ game.worth }}</s>
                  }
                  @if (game.ends_on) {
                    <span class="block" [class.text-warn]="isLate(game.ends_on)">{{
                      formatEnd(game.ends_on)
                    }}</span>
                  }
                </span>
                <app-icon name="external" class="shrink-0 text-muted" />
              </a>
            </li>
          }
        </ul>
        <div class="flex flex-wrap items-center gap-3 border-t border-line p-4">
          @if (visible().length < chosen().length) {
            <app-button variant="secondary" (click)="showsAll.set(true)">{{
              t().games.showAll(chosen().length)
            }}</app-button>
          }
          <!-- GamerPower asks for this link. -->
          <p class="ml-auto text-xs text-muted">
            {{ t().giveaways.source }}
            <a class="link" href="https://www.gamerpower.com" target="_blank" rel="noopener"
              >GamerPower.com</a
            >
          </p>
        </div>
      </app-folded-panel>
    }
  `,
})
export class GiveawayList {
  protected readonly t = t;
  protected readonly storeName = storeName;
  private readonly service = inject(InstancesService);
  /** What the bot knows, to tell what the user already has. */
  readonly games = input<FoundGame[]>([]);
  private readonly giveaways = lastingResource({ loader: () => this.service.giveaways() });
  protected readonly all = computed(() => this.giveaways.value() ?? []);
  protected readonly kinds = KINDS;
  private readonly choice = signal<Giveaway['kind'] | undefined>(undefined);
  /** The first kind that has something, until the user chooses. */
  protected readonly kind = computed(
    () => this.choice() ?? KINDS.find((kind) => this.count(kind) > 0) ?? 'game',
  );
  private readonly owned = computed(
    () =>
      new Map(
        this.games()
          .filter(({ state }) => state !== 'open')
          .map(({ title, store }) => [simplified(title), store]),
      ),
  );
  /** What the user can still get comes first, and what ends soon. */
  protected readonly chosen = computed(() =>
    this.all()
      .filter(({ kind }) => kind === this.kind())
      .sort(
        (a, b) =>
          Number(!!this.ownedAt(a)) - Number(!!this.ownedAt(b)) ||
          (a.ends_on ?? UNKNOWN_END).localeCompare(b.ends_on ?? UNKNOWN_END),
      ),
  );
  protected readonly showsAll = signal(false);
  protected readonly visible = computed(() =>
    this.showsAll() ? this.chosen() : this.chosen().slice(0, INITIAL_COUNT),
  );

  constructor() {
    pollWhileVisible(this.giveaways, REFRESH_MS);
  }

  protected readonly count = (kind: Giveaway['kind']) =>
    this.all().filter((giveaway) => giveaway.kind === kind).length;

  protected ownedAt({ title }: Giveaway): GameStore | undefined {
    const name = simplified(title);
    return name ? this.owned().get(name) : undefined;
  }

  protected readonly isLate = (day: string): boolean => [0, 1].includes(daysUntil(day));

  protected formatEnd(day: string): string {
    const texts = t().giveaways;
    return [texts.lastDay, texts.untilTomorrow][daysUntil(day)] ?? texts.until(formatDay(day));
  }

  protected choose(kind: Giveaway['kind']): void {
    this.choice.set(kind);
    this.showsAll.set(false);
  }
}
