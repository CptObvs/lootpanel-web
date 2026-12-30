import { Component, computed, input } from '@angular/core';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';

/** Without the last character, some systems would show them as emoji. */
const SUITS: Record<string, string> = {
  S: '\u2660\uFE0E',
  H: '\u2665\uFE0E',
  D: '\u2666\uFE0E',
  C: '\u2663\uFE0E',
};

/** A card such as "10H", or its back. */
@Component({
  selector: 'app-playing-card',
  imports: [Sprite],
  host: { class: 'playing-card', '[class.playing-card-red]': 'isRed()' },
  template: `
    @if (card()) {
      <span class="text-xl leading-none" aria-hidden="true">{{ rank() }}</span>
      <span class="text-3xl leading-none" aria-hidden="true">{{ suits[suit()] }}</span>
      <span class="sr-only">{{ t().casino.card(rank(), suit()) }}</span>
    } @else {
      <app-sprite class="m-auto size-10" name="chest" />
      <span class="sr-only">{{ t().casino.hiddenCard }}</span>
    }
  `,
})
export class PlayingCard {
  protected readonly t = t;
  protected readonly suits = SUITS;
  readonly card = input.required<string | null>();
  protected readonly rank = computed(() => this.card()?.slice(0, -1) ?? '');
  protected readonly suit = computed(() => this.card()?.slice(-1) ?? '');
  protected readonly isRed = computed(() => 'HD'.includes(this.suit()) && this.card() !== null);
}
