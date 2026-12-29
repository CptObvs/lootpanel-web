import { Component, computed, input } from '@angular/core';
import { botTypeInfo, type Instance } from '../miner-types';
import { Sprite } from './sprite';

/** Whether the bot works. Its picture moves only then. */
export const isLive = ({ status, crashing }: Instance): boolean =>
  status === 'running' && !crashing;

/** The picture of a kind of bot. */
@Component({
  selector: 'app-bot-slot',
  imports: [Sprite],
  host: { '[class]': '"slot tint-" + info().tint' },
  template: ` <app-sprite class="size-3/4" [name]="info().sprite" /> `,
})
export class BotSlot {
  readonly type = input.required<string>();
  protected readonly info = computed(() => botTypeInfo(this.type()));
}
