import {
  afterNextRender,
  Component,
  computed,
  inject,
  Injector,
  input,
  signal,
} from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { Button } from '../../../shared/components/button';
import { Icon } from '../../../shared/components/icon';
import { Sparkline } from '../../../shared/components/sparkline';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import type { Instance, PointsSettings, StreamerPoints } from '../../../shared/miner-types';
import { formatChange, formatNumber, sum } from '../../../shared/numbers';
import { addTwitchNames, invalidTwitchName, parseTwitchNames } from '../../../shared/twitch-names';
import { SavedValue } from '../../../shared/components/saved-value';

type Priority = PointsSettings['priority'];
const PRIORITIES: Priority[] = ['list_order', 'fewest_points', 'most_points'];

/** Longer lists are collapsed. Hiding just one row would not be worth the click. */
const SHOWN_COLLAPSED = 5;
const MAX_COLLAPSED = SHOWN_COLLAPSED + 1;

/** Whom a points miner watches, and in which order. Every change is saved at once. */
@Component({
  selector: 'app-streamer-list',
  imports: [Button, FormField, FormRoot, Icon, SavedValue, Sparkline],
  host: { class: 'panel block overflow-hidden' },
  template: `
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4">
      <div>
        <h2 class="panel-title">{{ t().twitch.streamers }}</h2>
        <p class="text-xs text-muted">{{ t().twitch.twoAtOnce }}</p>
      </div>
      @if (streamers().length > 1) {
        <div class="flex items-center gap-2">
          <label for="priority" class="text-xs font-medium whitespace-nowrap">{{
            t().twitch.priority
          }}</label>
          <select
            #select
            id="priority"
            class="field w-auto"
            [savedValue]="priority() ?? 'list_order'"
            [disabled]="saving()"
            (change)="savePriority(select.value)"
          >
            @for (option of priorities; track option) {
              <option [value]="option">
                {{ t().twitch.priorities[option] }}
              </option>
            }
          </select>
        </div>
      }
    </div>
    @if (streamers().length > 0) {
      <table class="data-table">
        <thead>
          <tr>
            <th scope="col">{{ t().bot.name }}</th>
            <th scope="col" class="number">{{ t().twitch.points }}</th>
            <th scope="col" class="number">{{ t().results.todayTitle }}</th>
            <th scope="col" class="max-lg:hidden">{{ t().results.thirtyDays }}</th>
            <th scope="col">
              <span class="sr-only">{{ t().common.actions }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          @for (streamer of visible(); track streamer.name) {
            <tr class="relative">
              <td class="font-medium md:whitespace-nowrap">
                @if (canMove()) {
                  <span class="inline-block w-5 shrink-0 font-normal text-muted max-md:-mr-1">{{
                    $index + 1
                  }}</span>
                }
                <span
                  class="inline-block size-2 shrink-0 rounded-full"
                  [class]="streamer.online ? 'bg-good' : 'bg-line-strong/50'"
                ></span>
                <a
                  [href]="'https://www.twitch.tv/' + streamer.name"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="underline-offset-4 hover:underline max-md:min-w-0 max-md:truncate md:ml-2"
                  >{{ streamer.name }}</a
                >
                @if (streamer.online) {
                  <span class="text-xs text-good max-md:sr-only md:ml-2">{{
                    t().results.live
                  }}</span>
                }
                @if (streamer.missing) {
                  <span
                    class="text-xs font-normal text-warn md:block md:pl-9"
                    [title]="t().twitch.missingHint"
                    >{{ t().twitch.missing }}</span
                  >
                }
                <!-- Instead of the other columns -->
                <span
                  class="ml-auto text-right font-normal whitespace-nowrap md:hidden"
                  [class]="canMove() ? 'pr-24' : 'pr-11'"
                >
                  {{ streamer.points === null ? '–' : formatNumber(streamer.points) }}
                  <span class="block text-xs text-muted"
                    >{{ formatChange(streamer.today) }} {{ t().results.today }}</span
                  >
                </span>
              </td>
              <td class="number max-md:hidden">
                {{ streamer.points === null ? '–' : formatNumber(streamer.points) }}
              </td>
              <td class="number max-md:hidden">
                {{ formatChange(streamer.today) }}
              </td>
              <td class="w-40 max-lg:hidden">
                <span class="flex items-center gap-3">
                  <app-sparkline class="h-5 w-14 shrink-0" [changes]="streamer.days" />
                  <span class="ml-auto">{{ formatChange(sum(streamer.days)) }}</span>
                </span>
              </td>
              <td
                class="w-px whitespace-nowrap max-md:absolute max-md:inset-y-0 max-md:gap-0 max-md:right-0 max-md:w-auto md:py-0.5"
              >
                @if (canMove()) {
                  <app-button
                    variant="ghost"
                    [class.invisible]="$first"
                    [label]="t().twitch.moveToTop(streamer.name)"
                    (click)="moveToTop(streamer.name, $event.target)"
                    ><app-icon name="to-top"
                  /></app-button>
                }
                <app-button
                  variant="ghost"
                  [label]="t().twitch.remove(streamer.name)"
                  [disabled]="saving()"
                  (click)="list.removeEntry(instance(), 'streamers', streamer.name)"
                  ><app-icon name="close"
                /></app-button>
              </td>
            </tr>
          }
        </tbody>
      </table>
      @if (streamers().length > maxCollapsed) {
        <div class="border-t border-line p-1 text-center">
          <app-button variant="ghost" [fullWidth]="true" (click)="expanded.set(!expanded())">
            <app-icon
              name="chevron-right"
              class="transition-transform duration-150"
              [class]="expanded() ? '-rotate-90' : 'rotate-90'"
            />
            {{ expanded() ? t().common.showLess : t().games.showAll(streamers().length) }}
          </app-button>
        </div>
      }
    }
    <form class="border-t border-line p-4" [formRoot]="newStreamers">
      <div class="flex max-w-md gap-2">
        <input
          type="text"
          autocapitalize="none"
          autocomplete="off"
          spellcheck="false"
          [formField]="newStreamers"
          [attr.aria-label]="t().twitch.addStreamers"
          [placeholder]="t().twitch.nameOrLink"
          class="field min-w-0 flex-1"
        />
        <app-button type="submit" variant="secondary" [loading]="saving()">{{
          t().twitch.add
        }}</app-button>
      </div>
      @if (error()) {
        <p class="mt-1.5 text-xs text-bad" role="alert">{{ error() }}</p>
      }
    </form>
  `,
})
export class StreamerList {
  protected readonly t = t;
  protected readonly formatNumber = formatNumber;
  protected readonly sum = sum;
  protected readonly formatChange = formatChange;
  protected readonly priorities = PRIORITIES;
  protected readonly list = inject(InstanceList);
  private readonly injector = inject(Injector);
  readonly instance = input.required<Instance>();
  readonly streamers = input.required<StreamerPoints[]>();

  protected readonly priority = computed(() => this.instance().points_settings?.priority);
  /** As the miner chooses them, so that the first ones are those it watches. */
  private readonly ordered = computed(() => {
    const factor = { list_order: 0, fewest_points: 1, most_points: -1 }[
      this.priority() ?? 'list_order'
    ];
    return [...this.streamers()].sort((a, b) => factor * ((a.points ?? 0) - (b.points ?? 0)));
  });
  protected readonly maxCollapsed = MAX_COLLAPSED;
  protected readonly expanded = signal(false);
  protected readonly visible = computed(() =>
    this.expanded() || this.streamers().length <= MAX_COLLAPSED
      ? this.ordered()
      : this.ordered().slice(0, SHOWN_COLLAPSED),
  );
  /** Otherwise the points decide. */
  protected readonly canMove = computed(
    () => this.priority() === 'list_order' && this.streamers().length > 1,
  );
  protected readonly newStreamers = form(signal(''), {
    submission: { action: async () => this.add() },
  });
  protected readonly saving = computed(() => this.list.isBusy(this.instance().id));
  protected readonly error = signal('');

  protected savePriority(value: string): void {
    const settings = this.instance().points_settings;
    if (!settings) return;
    const priority = value as Priority;
    this.list.update(this.instance().id, { points_settings: { ...settings, priority } });
  }

  /** Only the first two are watched, so this is the move that matters. */
  protected moveToTop(name: string, target: EventTarget | null): void {
    const names = [name, ...this.instance().streamers.filter((other) => other !== name)];
    // The row moves in the page, which takes the focus away, and the first row has no such button.
    const link = target instanceof Element ? target.closest('tr')?.querySelector('a') : null;
    this.save(names, () => afterNextRender(() => link?.focus(), { injector: this.injector }));
  }

  private add(): void {
    const names = parseTwitchNames(this.newStreamers().value());
    this.error.set(invalidTwitchName(names));
    if (this.error() || names.length === 0) return;
    this.save(addTwitchNames(this.instance().streamers, names), () => this.showAdded());
  }

  /** The new ones are at the end. */
  private showAdded(): void {
    this.newStreamers().reset('');
    this.expanded.set(true);
  }

  private save(streamers: string[], onSuccess?: () => void): void {
    this.list.update(this.instance().id, { streamers }, onSuccess);
  }
}
