import { Component, computed, input } from '@angular/core';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import { formatChange } from '../../../shared/numbers';
import { isBigWin } from '../wins';

/** What a round has brought, beyond the bet. */
@Component({
  selector: 'app-win-banner',
  imports: [Sprite],
  host: { '[class]': '"win" + (isBig() ? " win-big" : "")' },
  template: `
    <app-sprite class="size-9" name="coin" />
    <span class="text-3xl leading-none font-extrabold tabular-nums">{{
      formatChange(gain())
    }}</span>
    <span class="text-sm font-semibold">{{
      isBig() ? t().casino.bigWin : t().casino.coinsWon
    }}</span>
  `,
})
export class WinBanner {
  protected readonly t = t;
  protected readonly formatChange = formatChange;
  readonly gain = input.required<number>();
  protected readonly isBig = computed(() => isBigWin(this.gain()));
}
