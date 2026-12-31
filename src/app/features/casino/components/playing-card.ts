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

/** A card such as "10H", or its back. It turns over once it is known. */
@Component({
  selector: 'app-playing-card',
  imports: [Sprite],
  host: { class: 'playing-card', '[class.playing-card-hidden]': 'card() === null' },
  template: `
    <span class="playing-card-front" [class.playing-card-red]="isRed()" aria-hidden="true">
      <span>{{ rank() }}</span>
      <span>{{ suits[suit()] }}</span>
    </span>
    <span class="playing-card-back" aria-hidden="true"
      ><app-sprite class="size-8" name="chest"
    /></span>
    <span class="sr-only">{{
      card() ? t().casino.card(rank(), suit()) : t().casino.hiddenCard
    }}</span>
  `,
})
export class PlayingCard {
  protected readonly t = t;
  protected readonly suits = SUITS;
  readonly card = input.required<string | null>();
  protected readonly rank = computed(() => this.card()?.slice(0, -1) ?? '');
  protected readonly suit = computed(() => this.card()?.slice(-1) ?? '');
  protected readonly isRed = computed(() => ['H', 'D'].includes(this.suit()));
}
