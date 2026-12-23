import { Component, computed, input, output } from '@angular/core';
import { t } from '../i18n/i18n';
import { botTypeInfo } from '../miner-types';
import { BotSlot } from './bot-slot';
import { Button } from './button';

/** A kind of bot that the user can set up. Settings for it go inside the element. */
@Component({
  selector: 'app-bot-offer',
  imports: [BotSlot, Button],
  host: { class: 'panel flex flex-col items-center gap-4 p-5 text-center' },
  template: `
    <app-bot-slot class="size-16" [type]="type()" />
    <div class="grow">
      <h2 class="panel-title text-lg">{{ info().label }}</h2>
      <p class="mt-1 text-sm text-muted">{{ info().description }}</p>
    </div>
    <ng-content />
    <app-button [disabled]="disabled()" [loading]="loading()" (click)="chosen.emit()">
      {{ t().bot.setUp }}<span class="sr-only"> {{ info().label }}</span>
    </app-button>
  `,
})
export class BotOffer {
  readonly type = input.required<string>();
  readonly disabled = input(false);
  readonly loading = input(false);
  readonly chosen = output<void>();
  protected readonly t = t;
  protected readonly info = computed(() => botTypeInfo(this.type()));
}
