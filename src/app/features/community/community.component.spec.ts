import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { EMPTY } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { BlackjackRound } from '../../shared/blackjack-round';
import { CasinoService } from '../../shared/casino.service';
import { Chat } from '../../shared/chat';
import { InstancesService } from '../../shared/instances.service';
import { OnlineUsers } from '../../shared/online-users';
import { RouletteRound } from '../../shared/roulette-round';
import { CommunityComponent } from './community.component';

const NO_PARTS = { games: 0, drops: 0, points: 0, visiting: 0, casino: 0 };

const entry = (username: string, xp: number, recent: number, points: number) => ({
  user_id: `id of ${username}`,
  username,
  level: { number: 1, starts_at: 0, ends_at: 100 },
  total: { games: 0, drops: 0, points, xp, xp_parts: NO_PARTS },
  last_thirty_days: { games: 0, drops: 0, points, xp: recent, xp_parts: NO_PARTS },
  stores: 0,
  longest_streak: 0,
  badge: null,
  visits: 0,
  depth: 0,
  coins: username === 'fee' ? 9 : 0,
});

describe('CommunityComponent', () => {
  it('ranks by experience, shares places and sorts by other columns', async () => {
    localStorage.clear();
    const entries = [entry('mira', 20, 0, 50), entry('jonas', 50, 0, 10), entry('fee', 20, 0, 90)];
    TestBed.configureTestingModule({
      providers: [
        BlackjackRound,
        Chat,
        OnlineUsers,
        RouletteRound,
        {
          provide: CasinoService,
          useValue: {
            blackjack: () => new Promise(() => {}),
            roulette: () => new Promise(() => {}),
          },
        },
        provideRouter([]),
        {
          provide: InstancesService,
          useValue: {
            events$: EMPTY,
            leaderboard: async () => entries,
            chest: async () => ({ xp: null, streak: 0 }),
            chatMessages: async () => [],
          },
        },
        {
          provide: AuthService,
          useValue: {
            can: () => false,
            currentUser: () => ({ id: 'id of mira', username: 'renamed' }),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(CommunityComponent);
    const page: HTMLElement = fixture.nativeElement;
    const rows = () =>
      [...page.querySelectorAll('tbody tr')].map((row) =>
        [...row.querySelectorAll('td:first-child, app-user-name')]
          .map((cell) => cell.textContent!.trim())
          .join(' '),
      );
    const choose = async (text: string) => {
      [...page.querySelectorAll('button')]
        .find((button) => button.textContent!.trim() === text)!
        .click();
      await fixture.whenStable();
    };
    await fixture.whenStable();
    expect(rows()).toEqual(['1 mira', '1 jonas', '1 fee']);

    await choose('Total');
    expect(rows()).toEqual(['1 jonas', '2 mira', '2 fee']);

    expect(page.querySelector('section')!.textContent).toContain('20 / 100 XP');
    expect(page.textContent).toContain('31 XP to rank 1');

    await choose('Channel points');
    expect(rows()).toEqual(['1 fee', '2 mira', '3 jonas']);

    await choose('Coins');
    expect(rows()).toEqual(['1 fee', '2 jonas', '2 mira']);
  });
});
