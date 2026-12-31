import { inject, Service } from '@angular/core';
import { CasinoService, type BlackjackTable } from './casino.service';
import { SharedRound } from './shared-round';

/** The round of blackjack, provided by the layout like the one of roulette. */
@Service({ autoProvided: false })
export class BlackjackRound extends SharedRound<BlackjackTable> {
  constructor() {
    const casino = inject(CasinoService);
    super(
      () => casino.blackjack(),
      (table) => table.starts_in_ms ?? table.ends_in_ms,
      (event) => (event.type === 'blackjack' ? event.table : null),
    );
  }
}
