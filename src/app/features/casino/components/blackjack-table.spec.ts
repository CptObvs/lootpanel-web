import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../../core/auth/auth.service';
import { BlackjackRound } from '../../../shared/blackjack-round';
import {
  type BlackjackPlayer,
  type BlackjackTable as Table,
  CasinoService,
} from '../../../shared/casino.service';
import { BlackjackTable } from './blackjack-table';

const player = (user_id: string, more: Partial<BlackjackPlayer> = {}): BlackjackPlayer => ({
  user_id,
  hand: 0,
  username: user_id,
  flair: null,
  name_color: null,
  bet: 5,
  cards: [],
  total: 0,
  done: false,
  result: null,
  won: 0,
  pot: 0,
  ...more,
});
const EMPTY: Table = {
  version: 1,
  starts_in_ms: null,
  ends_in_ms: null,
  dealer: [],
  dealer_total: 0,
  players: [],
  pot: 0,
  last_round: null,
};
const round = (id: string, ...players: BlackjackPlayer[]) => ({
  id,
  dealer: ['9C', 'KD'],
  dealer_total: 19,
  players,
});

async function open(first: Table) {
  const table = signal<Table>(first);
  const answers: Record<string, Table> = {};
  const casino = {
    sitDown: vi.fn(async () => answers['sitDown']),
    move: vi.fn(async (move: string) => answers[move]),
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: CasinoService, useValue: casino },
      { provide: AuthService, useValue: { currentUser: () => ({ id: 'me' }) } },
      {
        provide: BlackjackRound,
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
  const fixture = TestBed.createComponent(BlackjackTable);
  fixture.componentRef.setInput('coins', 100);
  const page: HTMLElement = fixture.nativeElement;
  const seen = { balanceLoads: 0, wins: 0 };
  fixture.componentInstance.changed.subscribe(() => seen.balanceLoads++);
  fixture.componentInstance.won.subscribe(() => seen.wins++);
  await fixture.whenStable();
  const button = (text: string) =>
    [...page.querySelectorAll('button')].find((item) => item.textContent!.trim() === text)!;
  return {
    page,
    answers,
    casino,
    seen,
    button,
    async click(text: string) {
      button(text).click();
      await fixture.whenStable();
    },
    async tell(value: Table) {
      table.set(value);
      await fixture.whenStable();
    },
  };
}

describe('BlackjackTable', () => {
  it('plays a round next to others', async () => {
    const lena = player('lena', { cards: ['2H', '3H'] });
    const { page, answers, casino, seen, button, click, tell } = await open(EMPTY);
    const mine = player('me', { cards: ['KH', '6H'] });
    answers['sitDown'] = { ...EMPTY, version: 2, dealer: ['9C'], players: [lena, mine] };
    await click('Deal');
    expect(casino.sitDown).toHaveBeenCalledWith(5);
    expect(page.textContent).toContain('lena');
    expect(page.textContent).toContain('It is your turn.');
    expect(seen.balanceLoads).toBe(1);

    const stood = { ...mine, cards: ['KH', '6H', '5H'], done: true };
    answers['hit'] = { ...EMPTY, version: 3, dealer: ['9C'], players: [lena, stood] };
    await click('Hit');
    expect(page.textContent).toContain('Waiting for 1 player');
    expect(button('Stand').disabled).toBe(true);
    expect(seen).toEqual({ balanceLoads: 1, wins: 0 });

    const results = [
      { ...lena, result: 'lost' as const },
      { ...stood, result: 'won' as const, won: 10 },
    ];
    await tell({ ...EMPTY, version: 4, last_round: round('1', ...results) });
    expect(page.querySelector('app-win-banner')?.textContent).toContain('+5');
    expect(seen).toEqual({ balanceLoads: 2, wins: 1 });
    expect(button('Deal').disabled).toBe(false);
  });

  it('loads the balance if the end of a round was missed', async () => {
    const mine = player('me', { cards: ['KH', '6H'] });
    const { seen, tell } = await open({ ...EMPTY, dealer: ['9C'], players: [mine] });
    await tell({ ...EMPTY, version: 9, last_round: round('7', player('lena')) });
    expect(seen).toEqual({ balanceLoads: 1, wins: 0 });
  });

  it('lets others watch, and join only if there is a place', async () => {
    const players = ['a', 'b', 'c', 'd', 'e'].map((id) => player(id, { cards: ['2H', '3H'] }));
    const table = { ...EMPTY, dealer: ['9C'], players };
    // What was over before the page was opened is not shown.
    const { page, seen, button, tell } = await open({ ...table, last_round: round('1') });
    expect(page.textContent).toContain('Bet now to join the next round.');
    expect(button('Place bet').disabled).toBe(false);
    await tell({ ...table, version: 2, players: [...players, player('the sixth')] });
    expect(page.textContent).toContain('the sixth');
    expect(page.textContent).toContain('The table is full right now.');
    expect(button('Place bet').disabled).toBe(true);
    expect(seen.balanceLoads).toBe(0);
  });

  it('plays two hands after a split and counts them together', async () => {
    const { page, answers, button, click } = await open({
      ...EMPTY,
      dealer: ['9C'],
      players: [player('me', { cards: ['8S', '8H'] })],
    });
    const first = player('me', { cards: ['8S', '2C'] });
    const second = player('me', { hand: 1, cards: ['8H', '3C'] });
    answers['split'] = { ...EMPTY, version: 2, dealer: ['9C'], players: [first, second] };
    await click('Split');
    expect(page.textContent).toContain('10 / 11');
    expect(button('Split').disabled).toBe(true);

    const over = [
      { ...first, done: true, result: 'won' as const, won: 10 },
      { ...second, done: true, result: 'lost' as const },
    ];
    answers['stand'] = { ...EMPTY, version: 3, last_round: round('r', ...over) };
    await click('Stand');
    expect(page.querySelector('[role=status]')!.textContent).toContain('Draw');
  });
});
