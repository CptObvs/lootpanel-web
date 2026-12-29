import { Component, computed, input } from '@angular/core';
import { botTypeInfo, type Instance } from '../miner-types';
import { BotPicture } from './bot-picture';

/** Whether the bot works. Its picture moves only then. */
export const isLive = ({ status, crashing }: Instance): boolean =>
  status === 'running' && !crashing;

/** The picture of a kind of bot. */
@Component({
  selector: 'app-bot-slot',
  imports: [BotPicture],
  host: { '[class]': '"slot tint-" + info().tint' },
  template: ` <app-bot-picture class="size-3/4" [type]="type()" /> `,
})
export class BotSlot {
  readonly type = input.required<string>();
  protected readonly info = computed(() => botTypeInfo(this.type()));
}
