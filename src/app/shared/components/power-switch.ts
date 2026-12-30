import { Component, computed, inject, input } from '@angular/core';
import { isActive } from '../attention';
import { t } from '../i18n/i18n';
import { InstanceList } from '../instance-list';
import { displayedStatus, STATUS_STYLE } from '../instance-status';
import { botTypeInfo, type Instance, instanceName } from '../miner-types';
import { Glyph } from './glyph';
import { LoadingSpinner } from './loading-spinner';

/** Switches a bot on and off. How it is going is in its status. */
@Component({
  selector: 'app-power-switch',
  imports: [Glyph, LoadingSpinner],
  host: { class: 'block shrink-0 empty:hidden' },
  template: `
    @if (!removed()) {
      <!-- Not disabled while it works, so that it keeps the focus. -->
      <button
        type="button"
        role="switch"
        class="power"
        [attr.data-knob]="style().transitional ? 'between' : on() ? 'on' : 'off'"
        [attr.aria-label]="name()"
        [attr.aria-checked]="on()"
        [attr.aria-disabled]="blocked() || null"
        [attr.aria-busy]="blocked() || null"
        [title]="blocked() ? '' : on() ? t().bot.turnOff : t().bot.turnOn"
        (click)="toggle()"
      >
        <span class="power-knob">
          @if (style().transitional) {
            <app-loading-spinner />
          } @else {
            <app-glyph name="power" class="size-4" />
          }
        </span>
      </button>
    }
  `,
})
export class PowerSwitch {
  protected readonly t = t;
  private readonly list = inject(InstanceList);
  readonly instance = input.required<Instance>();

  protected readonly name = computed(() => instanceName(this.instance()));
  protected readonly removed = computed(() => botTypeInfo(this.instance().miner_type).removed);
  protected readonly style = computed(() => STATUS_STYLE[displayedStatus(this.instance())]);
  /** A bot that is stopping may be about to start again, so it is not off yet. */
  protected readonly on = computed(() => isActive(this.instance()));
  protected readonly blocked = computed(
    () => this.style().transitional || this.list.isBusy(this.instance().id),
  );

  protected toggle(): void {
    if (this.blocked()) return;
    this.list.control(this.instance().id, this.on() ? 'stop' : 'start');
  }
}
