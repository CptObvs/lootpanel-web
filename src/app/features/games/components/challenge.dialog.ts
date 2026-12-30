import { Component, inject, input, output, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { Modal } from '../../../shared/components/modal';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import { type Duel, InstancesService, type Player } from '../../../shared/instances.service';
import { trackLoading } from '../../../shared/loading';
import { DUEL_GAMES, DUEL_SPRITES } from '../duel-sprites';

/** Chooses a game and somebody to play it with. */
@Component({
  selector: 'app-challenge-dialog',
  imports: [Button, Modal, Sprite],
  template: `
    <dialog #dialog appModal aria-labelledby="challenge-title" (close)="close.emit()">
      <h2 id="challenge-title" class="panel-title">{{ t().play.newDuel }}</h2>
      <form
        class="mt-4 space-y-4"
        (submit)="$event.preventDefault(); challenge(opponent.value, dialog)"
      >
        <fieldset class="space-y-2">
          <legend class="field-label">{{ t().play.game }}</legend>
          @for (option of games; track option) {
            <label class="choice gap-3">
              <input
                type="radio"
                name="game"
                class="sr-only"
                [checked]="game() === option"
                (change)="game.set(option)"
              />
              <app-sprite class="size-8 shrink-0" [name]="sprites[option]" />
              <span>
                <span class="block font-semibold">{{ t().play.names[option] }}</span>
                <span class="block text-xs text-muted">{{ t().play.rules[option] }}</span>
              </span>
            </label>
          }
        </fieldset>
        <div>
          <label for="opponent" class="field-label">{{ t().play.opponent }}</label>
          <select #opponent id="opponent" class="field">
            @for (player of players(); track player.id) {
              <option [value]="player.id">{{ player.username }}</option>
            }
          </select>
        </div>
        @if (error()) {
          <p class="text-bad" role="alert">{{ error() }}</p>
        }
        <div class="flex justify-end gap-2">
          <app-button variant="secondary" (click)="dialog.close()">{{
            t().common.cancel
          }}</app-button>
          <app-button type="submit" [loading]="busy()">{{ t().play.challenge }}</app-button>
        </div>
      </form>
    </dialog>
  `,
})
export class ChallengeDialog {
  protected readonly t = t;
  protected readonly games = DUEL_GAMES;
  protected readonly sprites = DUEL_SPRITES;
  readonly players = input.required<Player[]>();
  readonly challenged = output<Duel>();
  readonly close = output();
  private readonly api = inject(InstancesService);
  protected readonly game = signal<Duel['game']>('hunt');
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected challenge(opponentId: string, dialog: HTMLDialogElement): void {
    if (this.busy()) return;
    this.error.set('');
    trackLoading(this.busy, this.api.challenge(this.game(), opponentId)).then(
      (duel) => {
        this.challenged.emit(duel);
        dialog.close();
      },
      (error: Error) => this.error.set(error.message),
    );
  }
}
