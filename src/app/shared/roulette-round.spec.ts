import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { CasinoService, type RouletteTable } from './casino.service';
import { InstancesService, type ServerUpdate } from './instances.service';
import { RouletteRound } from './roulette-round';

describe('RouletteRound', () => {
  it('ignores what was overtaken', async () => {
    const events = new Subject<ServerUpdate>();
    const table = (version: number, closes_in_ms: number | null = null): RouletteTable => ({
      version,
      closes_in_ms,
      players: [],
      last_spin: null,
      numbers: [],
    });
    TestBed.configureTestingModule({
      providers: [
        RouletteRound,
        { provide: InstancesService, useValue: { events$: events } },
        { provide: CasinoService, useValue: { roulette: async () => table(1) } },
      ],
    });
    const round = TestBed.inject(RouletteRound);
    events.next({ type: 'roulette', table: table(3, 60_000) });
    await Promise.resolve();
    round.update(table(2));
    expect(round.table()?.version).toBe(3);
    expect(round.closesAt()).toBeGreaterThan(Date.now());
    round.update(table(4));
    expect(round.closesAt()).toBeNull();
  });
});
