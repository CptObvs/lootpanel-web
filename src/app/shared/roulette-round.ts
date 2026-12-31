import { inject, Service } from '@angular/core';
import { CasinoService, type RouletteTable } from './casino.service';
import { SharedRound } from './shared-round';

/** The round of roulette. The layout provides it, so that the tabs can tell about players. */
@Service({ autoProvided: false })
export class RouletteRound extends SharedRound<RouletteTable> {
  constructor() {
    const casino = inject(CasinoService);
    super(
      () => casino.roulette(),
      (table) => table.closes_in_ms,
      (event) => (event.type === 'roulette' ? event.table : null),
    );
  }
}
