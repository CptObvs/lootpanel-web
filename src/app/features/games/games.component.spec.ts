import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { Duels } from '../../shared/duels';
import { type Duel, InstancesService, type ServerUpdate } from '../../shared/instances.service';
import { GamesComponent } from './games.component';

const duel = (id: string, changes: Partial<Duel>): Duel => ({
  id,
  game: 'hunt',
  status: 'open',
  opponent: { id: `id of ${id}`, username: id },
  my_turn: false,
  started: true,
  result: null,
  changed_at: '2026-01-01T00:00:00Z',
  hunt: { open: [], my_chests: 0, their_chests: 0, last_cell: null, hidden: [] },
  heist: null,
  ...changes,
});

describe('GamesComponent', () => {
  const events = new Subject<ServerUpdate>();
  let answer: Duel[];
  const api = {
    events$: events,
    games: async () => ({ duels: answer, players: [{ id: 'p', username: 'fee' }] }),
    lock: async () => ({
      day: '2026-01-01',
      status: 'playing',
      guesses: [],
      code: null,
      others: [],
    }),
    dig: vi.fn(async () => answer[0]),
    sendBots: vi.fn(async () => answer[0]),
    guessLock: vi.fn(async () => api.lock()),
  };

  async function render() {
    TestBed.configureTestingModule({
      providers: [Duels, provideRouter([]), { provide: InstancesService, useValue: api }],
    });
    const fixture = TestBed.createComponent(GamesComponent);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    const click = async (button: Element | undefined | null) => {
      (button as HTMLButtonElement).click();
      await fixture.whenStable();
    };
    const byText = (text: string) =>
      [...page.querySelectorAll('button')].find((button) => button.textContent!.trim() === text);
    return { fixture, page, click, byText };
  }

  it('opens the duel that waits for the user and only digs in their turn', async () => {
    answer = [duel('jonas', {}), duel('mira', { my_turn: true })];
    const { fixture, page, click } = await render();
    const names = () =>
      [...page.querySelectorAll('app-duel-row > button .font-semibold')].map(
        (name) => name.textContent,
      );
    expect(names()).toEqual(['mira', 'jonas']);
    const cells = () => page.querySelectorAll('app-hunt-board button');
    await click(cells()[8]);
    expect(api.dig).toHaveBeenCalledExactlyOnceWith('mira', 8);

    answer = [duel('jonas', {}), duel('mira', {})];
    events.next({ type: 'duel' });
    await fixture.whenStable();
    await click(cells()[9]);
    expect(api.dig).toHaveBeenCalledOnce();
  });

  it('sends exactly ten bots', async () => {
    const heist = { values: [3, 1, 2, 5, 4], mine: null, theirs: null, opponent_ready: true };
    answer = [
      duel('mira', { my_turn: true, game: 'heist', hunt: null, heist: { ...heist, earlier: [] } }),
    ];
    const { page, click, byText } = await render();
    for (let bot = 0; bot < 9; bot++) await click(page.querySelector('[aria-label*="more for 5"]'));
    expect(byText('Send bots')!.disabled).toBe(true);
    await click(page.querySelector('[aria-label*="more for 1"]'));
    await click(page.querySelector('[aria-label*="more for 2"]'));
    await click(byText('Send bots'));
    expect(api.sendBots).toHaveBeenCalledWith('mira', [0, 1, 0, 9, 0]);
  });

  it('guesses the lock with the keyboard', async () => {
    answer = [];
    const { fixture, page, click, byText } = await render();
    const lock = page.querySelector('app-daily-lock')!;
    for (const key of ['1', '7', '6', 'Backspace', '2', '3', '6', '5']) {
      lock.dispatchEvent(new KeyboardEvent('keydown', { key }));
    }
    await fixture.whenStable();
    await click(byText('Try'));
    expect(api.guessLock).toHaveBeenCalledWith('2026-01-01', '0125');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Coin');
  });
});
