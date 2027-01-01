import { Component, computed, input } from '@angular/core';
import { t } from '../i18n/i18n';
import type { Instance } from '../miner-types';
import { injectTwitchNow } from '../results';
import { Sprite } from './sprite';

/** Whom a running Twitch bot watches and how far its next drop is, in one line. */
@Component({
  selector: 'app-bot-now',
  imports: [Sprite],
  host: { class: 'flex min-w-0 items-center gap-x-4 text-xs empty:hidden' },
  template: `
    @if (names()) {
      <span class="tint-twitch flex min-w-0 items-center gap-2" [title]="t().now.title">
        <span class="on-air on-air-small" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="sr-only">{{ t().now.title }}:</span>
        <span class="truncate">{{ names() }}</span>
      </span>
      @if (next(); as drop) {
        <span class="flex shrink-0 items-center gap-1.5" [title]="t().now.next(drop.reward)">
          <app-sprite class="size-5" name="parachute" />
          <span class="progress h-2 w-16" aria-hidden="true">
            <span
              class="block h-full bg-brand"
              [style.width.%]="(drop.minutes / drop.required_minutes) * 100"
            ></span>
          </span>
          <span class="sr-only"
            >{{ t().now.next(drop.reward) }},
            {{ t().now.minutes(drop.minutes, drop.required_minutes) }}</span
          >
        </span>
      }
    }
  `,
})
export class BotNow {
  protected readonly t = t;
  readonly instance = input.required<Instance>();
  private readonly now = injectTwitchNow(computed(() => this.instance().id));
  protected readonly names = computed(() =>
    (this.now.value()?.watching ?? []).map(({ name }) => name).join(', '),
  );
  protected readonly next = computed(() =>
    this.now.value()?.campaign?.drops.find(({ claimed }) => !claimed),
  );
}
