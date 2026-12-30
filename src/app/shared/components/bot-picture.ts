import { Component, computed, input } from '@angular/core';
import { botTypeInfo, type Platform } from '../miner-types';
import { storeStyle } from '../stores';
import { Sprite } from './sprite';

/** From simpleicons.org (CC0), one path in a square of 24 × 24. */
const LOGOS: Partial<Record<Platform, string>> = {
  twitch:
    'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z',
  kick: 'M1.333 0h8v5.333H12V2.667h2.667V0h8v8H20v2.667h-2.667v2.666H20V16h2.667v8h-8v-2.667H12v-2.666H9.333V24h-8Z',
  steam: storeStyle('steam').logo,
};

/** The logo of the platform a bot is for, or the bot's own picture. As big as its class says. */
@Component({
  selector: 'app-bot-picture',
  imports: [Sprite],
  host: { class: 'block shrink-0', 'aria-hidden': 'true' },
  template: `
    @if (logo(); as path) {
      <svg class="platform-logo size-full p-[8%]" viewBox="0 0 24 24"><path [attr.d]="path" /></svg>
    } @else {
      <app-sprite class="size-full" [name]="info().sprite" />
    }
  `,
})
export class BotPicture {
  readonly type = input.required<string>();
  protected readonly info = computed(() => botTypeInfo(this.type()));
  protected readonly logo = computed(() => LOGOS[this.info().platform]);
}
