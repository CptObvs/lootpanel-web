import { computed, inject, Service } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type Duel, InstancesService } from './instances.service';
import { lastingResource } from './lasting-resource';

/** The games against others. The layout provides it, so that the navigation can tell whose turn it is. */
@Service({ autoProvided: false })
export class Duels {
  private readonly api = inject(InstancesService);
  private readonly answer = lastingResource({ loader: () => this.api.games() });
  readonly error = this.answer.error;
  readonly loaded = computed(() => this.answer.value() !== undefined);
  readonly players = computed(() => this.answer.value()?.players ?? []);
  /** Those that wait for the user first, then the other open ones, each the latest first. */
  readonly all = computed(() => {
    const rank = (duel: Duel) => (duel.my_turn ? 0 : duel.status === 'open' ? 1 : 2);
    return [...(this.answer.value()?.duels ?? [])].sort((a, b) => rank(a) - rank(b));
  });
  readonly waiting = computed(() => this.all().filter(({ my_turn }) => my_turn).length);

  constructor() {
    this.api.events$.pipe(takeUntilDestroyed()).subscribe(({ type }) => {
      if (type === 'connected' || type === 'duel') this.reload();
    });
  }

  /** Shows the state after a move at once, or adds a new duel. */
  replace(duel: Duel): void {
    const answer = this.answer.value();
    if (!answer) return;
    const others = answer.duels.filter(({ id }) => id !== duel.id);
    this.answer.set({ ...answer, duels: [duel, ...others] });
  }

  reload(): void {
    this.answer.reload();
  }
}
