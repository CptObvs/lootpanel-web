import { Component, computed, input } from '@angular/core';
import { botTypeInfo, type Instance } from '../miner-types';
import { Sprite } from './sprite';

export type BotMood = 'live' | 'asleep' | 'still';

export const moodOf = ({ status, crashing }: Instance): BotMood =>
  status === 'running' && !crashing ? 'live' : 'asleep';

/** The picture of a kind of bot. It moves while the bot works and is pale while it does not. */
@Component({
  selector: 'app-bot-slot',
  imports: [Sprite],
  host: { '[class]': '"slot tint-" + info().tint' },
  template: `
    <app-sprite
      class="size-3/4"
      [class.animate-bob]="mood() === 'live'"
      [class.opacity-50]="mood() === 'asleep'"
      [name]="info().sprite"
    />
  `,
})
export class BotSlot {
  readonly type = input.required<string>();
  readonly mood = input<BotMood>('still');
  protected readonly info = computed(() => botTypeInfo(this.type()));
}
