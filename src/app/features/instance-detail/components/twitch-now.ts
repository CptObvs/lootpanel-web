import { Component, computed, inject, input, signal } from '@angular/core';
import { Icon } from '../../../shared/components/icon';
import { SavedValue } from '../../../shared/components/saved-value';
import { Sprite } from '../../../shared/components/sprite';
import { injectNow } from '../../../shared/clock';
import { formatDuration, MINUTE_MS } from '../../../shared/dates';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import { InstancesService } from '../../../shared/instances.service';
import { trackLoading } from '../../../shared/loading';
import { botTypeInfo, type Instance } from '../../../shared/miner-types';
import { formatShort } from '../../../shared/numbers';
import { injectTwitchNow } from '../../../shared/results';
import { ToastService } from '../../../shared/toast.service';

/** So many count at Twitch. */
const MOST_STREAMS = 2;

/** What a running Twitch bot watches, and how far its next drop is. Empty if the bot does not tell. */
@Component({
  selector: 'app-twitch-now',
  imports: [Icon, SavedValue, Sprite],
  host: { class: 'block empty:hidden' },
  template: `
    @if (watching().length > 0) {
      <section class="panel overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 p-4 pb-3">
          <div>
            <h2 class="panel-title">{{ t().now.title }}</h2>
            @if (isForDrops()) {
              <p class="text-xs text-muted">{{ t().now.oneForDrops }}</p>
            }
          </div>
          @if (!isForDrops()) {
            <span class="tag tabular-nums" [title]="t().twitch.twoAtOnce">{{
              t().now.streams(watching().length, MOST_STREAMS)
            }}</span>
          }
          @if (now.value()!.channels.length > 0) {
            <label class="flex min-w-0 items-center gap-2 text-xs font-medium">
              {{ t().now.channel }}
              <select
                #select
                class="field w-48 min-w-0"
                [savedValue]="chosen()"
                [disabled]="saving()"
                (change)="choose(select.value)"
              >
                <option value="">{{ t().now.automatic }}</option>
                @if (chosen()) {
                  <option [value]="chosen()">{{ watching()[0].name }}</option>
                }
                @for (channel of now.value()!.channels; track channel.id) {
                  <option [value]="channel.id">
                    {{ channel.name }} ({{ channel.game }}, {{ formatShort(channel.viewers ?? 0) }})
                  </option>
                }
              </select>
            </label>
          }
        </div>
        <ul class="grid gap-3 px-4 pb-4 sm:grid-cols-2">
          @for (channel of watching(); track channel.name) {
            <li
              class="tint-twitch flex min-w-0 items-center gap-3 rounded-lg bg-canvas p-2.5 shadow-groove"
            >
              <span class="on-air" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="min-w-0">
                <a
                  class="block truncate text-sm font-semibold underline-offset-4 hover:underline"
                  [href]="'https://www.twitch.tv/' + channel.name"
                  target="_blank"
                  rel="noopener noreferrer"
                  >{{ channel.name }}</a
                >
                @if (channel.game) {
                  <span class="block truncate text-xs text-muted"
                    >{{ channel.game }},
                    {{ t().now.viewers(formatShort(channel.viewers ?? 0)) }}</span
                  >
                }
              </span>
            </li>
          }
          @if (!isForDrops() && watching().length === 1) {
            <li
              class="flex items-center rounded-lg border border-dashed border-line p-2.5 text-sm text-muted"
            >
              {{ t().now.free }}
            </li>
          }
        </ul>
        @if (now.value()!.campaign; as campaign) {
          <div class="border-t border-line p-4">
            <div class="flex items-start gap-3">
              <app-sprite
                class="size-9 shrink-0"
                [class.animate-bob]="!!next()"
                [name]="next() ? 'parachute' : 'chest'"
              />
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold">
                  {{ next() ? t().now.next(next()!.reward) : t().now.allClaimed }}
                </p>
                <p class="text-xs text-muted">
                  @if (left()) {
                    {{ t().now.left(left()) }}
                  }
                  {{ campaign.game }}: {{ campaign.name }}
                  @if (endsIn()) {
                    ({{ t().now.ends(endsIn()) }})
                  }
                </p>
              </div>
              <span class="shrink-0 text-xs text-muted tabular-nums">{{
                t().now.count(claimed(), campaign.drops.length)
              }}</span>
            </div>
            <ol class="mt-3 flex gap-1">
              @for (drop of campaign.drops; track $index) {
                <li
                  class="progress h-3 flex-1"
                  [title]="
                    drop.reward + ', ' + t().now.minutes(drop.minutes, drop.required_minutes)
                  "
                >
                  <span class="sr-only"
                    >{{ drop.reward }},
                    {{ t().now.minutes(drop.minutes, drop.required_minutes) }}</span
                  >
                  <div
                    [class.bg-good]="drop.claimed"
                    [class.filling]="drop === next()"
                    [style.width.%]="
                      drop.claimed ? 100 : (drop.minutes / drop.required_minutes) * 100
                    "
                  ></div>
                </li>
              }
            </ol>
          </div>
        }
        @if (hasOther()) {
          <p class="flex items-start gap-2 border-t border-line px-4 py-3 text-xs text-muted">
            <app-icon name="question" class="mt-0.5 shrink-0" />{{ t().now.shared }}
          </p>
        }
      </section>
    }
  `,
})
export class TwitchNow {
  protected readonly t = t;
  protected readonly MOST_STREAMS = MOST_STREAMS;
  protected readonly formatShort = formatShort;
  private readonly service = inject(InstancesService);
  private readonly list = inject(InstanceList);
  private readonly toast = inject(ToastService);
  private readonly time = injectNow();
  readonly instance = input.required<Instance>();

  protected readonly now = injectTwitchNow(computed(() => this.instance().id));
  protected readonly saving = signal(false);
  protected readonly watching = computed(() =>
    this.instance().status === 'running' ? (this.now.value()?.watching ?? []) : [],
  );
  /** This kind of bot only watches one stream. */
  protected readonly isForDrops = computed(
    () => !botTypeInfo(this.instance().miner_type).hasStreamers,
  );
  protected readonly chosen = computed(() =>
    this.now.value()?.chosen ? String(this.watching()[0]?.id ?? '') : '',
  );
  private readonly drops = computed(() => this.now.value()?.campaign?.drops ?? []);
  protected readonly claimed = computed(() => this.drops().filter((drop) => drop.claimed).length);
  protected readonly next = computed(() => this.drops().find((drop) => !drop.claimed));
  protected readonly left = computed(() => {
    const next = this.next();
    const minutes = next ? next.required_minutes - next.minutes : 0;
    // The bot only knows full minutes.
    return minutes > 0 ? formatDuration(minutes * MINUTE_MS).replace(' 0s', '') : '';
  });
  protected readonly endsIn = computed(() => {
    const end = this.now.value()?.campaign?.ends_at;
    const left = end ? new Date(end).getTime() - this.time() : 0;
    return left > 0 ? formatDuration(left) : '';
  });
  /** Another bot of the same user that watches Twitch now. */
  protected readonly hasOther = computed(() => {
    const { id, user_id } = this.instance();
    return this.list
      .instances()
      .some(
        (other) =>
          other.id !== id &&
          other.user_id === user_id &&
          other.status === 'running' &&
          botTypeInfo(other.miner_type).platform === 'twitch',
      );
  });

  protected choose(channel: string): void {
    trackLoading(
      this.saving,
      this.service.watchChannel(this.instance().id, channel ? Number(channel) : undefined),
    )
      .catch(this.toast.showError)
      .then(() => this.now.reload());
  }
}
