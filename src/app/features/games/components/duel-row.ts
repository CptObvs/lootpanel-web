import { Component, computed, ElementRef, inject, input, output, signal } from '@angular/core';
import { Button } from '../../../shared/components/button';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog';
import { Icon } from '../../../shared/components/icon';
import { Sprite } from '../../../shared/components/sprite';
import { Duels } from '../../../shared/duels';
import { burst } from '../../../shared/effects';
import { t } from '../../../shared/i18n/i18n';
import { type Duel, InstancesService } from '../../../shared/instances.service';
import { trackLoading } from '../../../shared/loading';
import { ToastService } from '../../../shared/toast.service';
import { DUEL_SPRITES } from '../duel-sprites';
import { HUNT_GOAL } from '../hunt-cells';
import { HeistBoard } from './heist-board';
import { HuntBoard } from './hunt-board';

/** A duel in the list, and its board while it is open. */
@Component({
  selector: 'app-duel-row',
  imports: [Button, ConfirmDialog, HeistBoard, HuntBoard, Icon, Sprite],
  host: { class: 'block' },
  template: `
    <button
      type="button"
      class="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left hover:bg-raised"
      [attr.aria-expanded]="isOpen()"
      (click)="toggled.emit()"
    >
      <app-sprite class="size-8 shrink-0" [name]="sprites[duel().game]" />
      <span class="min-w-0 flex-1">
        <span class="block truncate font-semibold">{{ duel().opponent.username }}</span>
        <span class="block text-xs text-muted">{{ t().play.names[duel().game] }}</span>
      </span>
      <span
        class="tag"
        [class]="duel().my_turn ? 'bg-accent text-on-accent' : ''"
        [class.text-good]="duel().result === 'won'"
        >{{ state() }}</span
      >
      <app-icon
        name="chevron-right"
        class="shrink-0 text-muted transition-transform duration-150"
        [class.rotate-90]="isOpen()"
      />
    </button>
    @if (isOpen()) {
      <div class="mx-auto max-w-sm px-4 pt-2 pb-5">
        @if (duel().hunt; as hunt) {
          <p class="mb-3 flex items-baseline justify-between gap-3 text-sm" role="status">
            <span
              ><b class="text-lg text-brand tabular-nums">{{ hunt.my_chests }}</b>
              {{ t().community.you }}</span
            >
            <span class="text-xs text-muted">{{ t().play.goal(goal) }}</span>
            <span class="min-w-0 truncate"
              >{{ duel().opponent.username }}
              <b class="text-lg tabular-nums">{{ hunt.their_chests }}</b></span
            >
          </p>
          <app-hunt-board [duel]="duel()" [busy]="busy()" (dig)="dig($event)" />
        } @else {
          <app-heist-board [duel]="duel()" [busy]="busy()" (send)="sendBots($event)" />
        }
        <div class="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          @if (duel().status === 'open') {
            <p class="min-w-0 flex-1 basis-40">{{ t().play.rules[duel().game] }}</p>
            <app-button variant="ghost" [disabled]="busy()" (click)="askToGiveUp()">{{
              duel().started ? t().play.giveUp : t().play.cancel
            }}</app-button>
          } @else {
            <app-button
              class="ml-auto"
              variant="secondary"
              [loading]="busy()"
              (click)="playAgain()"
              >{{ t().play.again }}</app-button
            >
          }
        </div>
      </div>
    }
    @if (givesUp()) {
      <app-confirm-dialog
        [title]="t().play.giveUpTitle"
        [message]="t().play.giveUpText(duel().opponent.username)"
        [action]="t().play.giveUp"
        (confirmed)="giveUp()"
        (close)="givesUp.set(false)"
      />
    }
  `,
})
export class DuelRow {
  protected readonly t = t;
  protected readonly goal = HUNT_GOAL;
  protected readonly sprites = DUEL_SPRITES;
  readonly duel = input.required<Duel>();
  readonly isOpen = input.required<boolean>();
  readonly toggled = output();
  readonly challenged = output<Duel>();
  private readonly api = inject(InstancesService);
  private readonly duels = inject(Duels);
  private readonly toast = inject(ToastService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly busy = signal(false);
  protected readonly givesUp = signal(false);

  protected readonly state = computed(() => {
    const { my_turn, status, result } = this.duel();
    if (status === 'open') return my_turn ? t().play.yourTurn : t().play.waiting;
    return result ? t().play.results[result] : t().play.cancelled;
  });

  protected async dig(cell: number): Promise<void> {
    const before = this.duel().hunt!.my_chests;
    const after = await this.run(this.api.dig(this.duel().id, cell));
    if (after && after.hunt!.my_chests > before) {
      burst(this.element.querySelectorAll('app-hunt-board button')[cell]);
    }
  }

  protected sendBots(bots: number[]): void {
    this.run(this.api.sendBots(this.duel().id, bots));
  }

  /** Before the opponent has played, nobody loses. */
  protected askToGiveUp(): void {
    if (this.duel().started) this.givesUp.set(true);
    else this.giveUp();
  }

  protected giveUp(): void {
    this.run(this.api.giveUp(this.duel().id));
  }

  protected async playAgain(): Promise<void> {
    const { game, opponent } = this.duel();
    const duel = await this.run(this.api.challenge(game, opponent.id));
    if (duel) this.challenged.emit(duel);
  }

  /** Also after a mistake: somebody else may have been faster. */
  private run(move: Promise<Duel>): Promise<Duel | void> {
    return trackLoading(
      this.busy,
      move
        .then((duel) => {
          this.duels.replace(duel);
          return duel;
        })
        .catch(this.toast.showError)
        .finally(() => this.duels.reload()),
    );
  }
}
