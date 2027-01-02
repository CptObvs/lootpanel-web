import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { CasinoService, type RouletteTable as Table } from '../../../shared/casino.service';
import { InstancesService } from '../../../shared/instances.service';
import { RouletteRound } from '../../../shared/roulette-round';
import { RouletteTable } from './roulette-table';

const player = (user_id: string, amount: number, ready = false) => ({
  user_id,
  username: user_id,
  flair: null,
  name_color: null,
  bets: [{ field: 'red' as const, pick: null, amount }],
  ready,
});
const EMPTY: Table = { version: 1, closes_in_ms: null, players: [], last_spin: null, numbers: [] };

describe('RouletteTable', () => {
  it('bets in the shared round and shows what it brought', async () => {
    const table = signal<Table>(EMPTY);
    const events$ = new Subject<unknown>();
    const bet = vi.fn(async (bets: unknown[], ready: boolean) => ({
      ...EMPTY,
      closes_in_ms: 60_000,
      players: [player('lena', 20), ...(bets.length ? [player('me', 5, ready)] : [])],
    }));
    TestBed.configureTestingModule({
      providers: [
        { provide: InstancesService, useValue: { events$ } },
        { provide: CasinoService, useValue: { bet } },
        { provide: AuthService, useValue: { currentUser: () => ({ id: 'me' }) } },
        {
          provide: RouletteRound,
          useValue: {
            table,
            closesAt: signal(null),
            error: signal(''),
            update: (value: Table) => table.set(value),
            load: () => {},
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(RouletteTable);
    fixture.componentRef.setInput('coins', 100);
    let balanceLoads = 0;
    fixture.componentInstance.changed.subscribe(() => balanceLoads++);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    const click = async (text: string) => {
      [...page.querySelectorAll('button')]
        .find((button) => button.textContent!.includes(text))!
        .click();
      await fixture.whenStable();
    };

    await click('Red');
    await click('Bet 5');
    expect(bet).toHaveBeenLastCalledWith([{ field: 'red', pick: null, amount: 5 }], false);
    expect(page.textContent).toContain('lena');
    expect(balanceLoads).toBe(1);

    events$.next({
      type: 'reaction',
      reaction: { game: 'roulette', username: 'mira', reaction: 'heart' },
    });
    await fixture.whenStable();
    expect(page.querySelector('.reaction')!.textContent).toContain('mira');

    await click('Ready');
    expect(bet).toHaveBeenLastCalledWith([{ field: 'red', pick: null, amount: 5 }], true);
    expect(balanceLoads).toBe(1);

    const result = { username: 'me', user_id: 'me', flair: null, name_color: null };
    table.set({
      ...EMPTY,
      last_spin: { id: '1', number: 32, results: [{ ...result, stake: 5, won: 10 }] },
      numbers: [32],
    });
    await fixture.whenStable();
    expect(page.querySelector('app-win-banner')?.textContent).toContain('+5');
    expect(balanceLoads).toBe(2);
    // The bet stays for another round.
    expect(page.textContent).toContain('Bet 5');

    // Missed the end of a round, so only the balance can tell.
    await click('Bet 5');
    expect(balanceLoads).toBe(3);
    table.set({ ...EMPTY, version: 9 });
    await fixture.whenStable();
    expect(balanceLoads).toBe(4);
  });
});
