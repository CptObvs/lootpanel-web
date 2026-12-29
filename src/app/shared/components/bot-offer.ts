import { Component, computed, input, output } from '@angular/core';
import { botTypeInfo } from '../miner-types';
import { Sprite } from './sprite';

/** A kind of bot that the user can set up with a click. */
@Component({
  selector: 'app-bot-offer',
  imports: [Sprite],
  template: `
    <button
      type="button"
      class="group panel flex size-full flex-col overflow-hidden text-left transition-colors duration-150 enabled:hover:border-brand disabled:opacity-60"
      [disabled]="disabled()"
      (click)="chosen.emit()"
    >
      <span [class]="'stage grid h-28 w-full shrink-0 place-items-center tint-' + info().tint">
        <app-sprite class="size-20 group-enabled:group-hover:animate-bob" [name]="info().sprite" />
      </span>
      <span class="block p-4">
        <span class="block text-lg leading-6 font-semibold">{{ info().label }}</span>
        <span class="mt-1 block text-sm text-muted">{{ info().description }}</span>
      </span>
    </button>
  `,
})
export class BotOffer {
  readonly type = input.required<string>();
  readonly disabled = input(false);
  readonly chosen = output<void>();
  protected readonly info = computed(() => botTypeInfo(this.type()));
}
