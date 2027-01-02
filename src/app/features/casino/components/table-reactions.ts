import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  type CasinoGame,
  CasinoService,
  type Reaction,
  REACTIONS,
  type TableReaction,
} from '../../../shared/casino.service';
import { Sprite } from '../../../shared/components/sprite';
import { t } from '../../../shared/i18n/i18n';
import { InstancesService } from '../../../shared/instances.service';
import { ToastService } from '../../../shared/toast.service';

const MAX_REACTIONS = 5;
/** As in casino.css. */
const REACTION_MS = 1_500;

/** What others at the table have just sent. It rises over the table and is gone again. */
@Component({
  selector: 'app-rising-reactions',
  imports: [Sprite],
  host: { class: 'pointer-events-none absolute inset-x-0 z-6 h-0', 'aria-hidden': 'true' },
  template: `
    @for (item of shown(); track item) {
      <span class="reaction" [style.left.%]="item.place">
        <app-sprite class="size-8" [name]="item.reaction" />{{ item.username }}
      </span>
    }
  `,
})
export class RisingReactions {
  readonly game = input.required<CasinoGame>();
  /** Each at its place from the left. */
  protected readonly shown = signal<(TableReaction & { place: number })[]>([]);

  constructor() {
    const timers = new Set<number>();
    inject(DestroyRef).onDestroy(() => timers.forEach(clearTimeout));
    inject(InstancesService)
      .events$.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event.type !== 'reaction' || event.reaction.game !== this.game()) return;
        const item = { ...event.reaction, place: 15 + Math.random() * 70 };
        this.shown.update((others) => [...others.slice(1 - MAX_REACTIONS), item]);
        const timer = window.setTimeout(() => {
          timers.delete(timer);
          this.shown.update((others) => others.filter((other) => other !== item));
        }, REACTION_MS);
        timers.add(timer);
      });
  }
}

/** What everybody can send to the others at the table. */
@Component({
  selector: 'app-reaction-buttons',
  imports: [Sprite],
  host: {
    class: 'flex shrink-0',
    role: 'group',
    '[attr.aria-label]': 't().casino.reactions.title',
  },
  template: `
    @for (reaction of reactions; track reaction) {
      <button
        type="button"
        class="reaction-button"
        [attr.aria-label]="t().casino.reactions[reaction]"
        [title]="t().casino.reactions[reaction]"
        (click)="send(reaction)"
      >
        <app-sprite class="size-6" [name]="reaction" />
      </button>
    }
  `,
})
export class ReactionButtons {
  protected readonly t = t;
  protected readonly reactions = REACTIONS;
  private readonly casino = inject(CasinoService);
  private readonly toast = inject(ToastService);
  readonly game = input.required<CasinoGame>();

  protected send(reaction: Reaction): void {
    this.casino.react(this.game(), reaction).catch(this.toast.showError);
  }
}
