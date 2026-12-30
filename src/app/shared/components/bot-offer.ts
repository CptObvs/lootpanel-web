import { Component, computed, input, output } from '@angular/core';
import { t } from '../i18n/i18n';
import { botTypeInfo, type Platform, typesOf } from '../miner-types';
import { BotPicture } from './bot-picture';
import { Sprite } from './sprite';

/** A platform for which the user can set up a bot with a click. */
@Component({
  selector: 'app-bot-offer',
  imports: [BotPicture, Sprite],
  template: `
    <button
      type="button"
      class="group panel flex size-full flex-col overflow-hidden text-left transition-colors duration-150 enabled:hover:border-brand disabled:opacity-60"
      [disabled]="disabled()"
      (click)="chosen.emit(type())"
    >
      <span [class]="'stage grid h-28 w-full shrink-0 place-items-center tint-' + info().tint">
        <app-bot-picture class="size-20 group-enabled:group-hover:animate-bob" [type]="type()" />
      </span>
      <span class="block p-4">
        <span class="block text-lg leading-6 font-semibold">{{ texts().name }}</span>
        <span class="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
          @for (sprite of info().collects; track sprite) {
            <app-sprite class="size-5 shrink-0" [name]="sprite" />
          }
          {{ texts().offers }}
        </span>
      </span>
    </button>
  `,
})
export class BotOffer {
  readonly platform = input.required<Platform>();
  readonly disabled = input(false);
  /** The type of bot to begin with. */
  readonly chosen = output<string>();
  protected readonly type = computed(() => typesOf(this.platform())[0]);
  protected readonly info = computed(() => botTypeInfo(this.type()));
  protected readonly texts = computed(() => t().platforms[this.platform()]);
}
