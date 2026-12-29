import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../core/auth/auth.service';
import { InstancesService } from '../../shared/instances.service';
import { LeaderboardComponent } from './leaderboard.component';

const entry = (username: string, games: number, points: number) => ({
  username,
  total: { games, drops: 0, points },
  last_thirty_days: { games: 0, drops: 0, points },
});

describe('LeaderboardComponent', () => {
  it('sorts by the chosen value and shares places', async () => {
    const entries = [entry('mira', 2, 50), entry('jonas', 5, 10), entry('fee', 2, 90)];
    TestBed.configureTestingModule({
      providers: [
        { provide: InstancesService, useValue: { leaderboard: async () => entries } },
        { provide: AuthService, useValue: { currentUser: () => ({ username: 'mira' }) } },
      ],
    });
    const fixture = TestBed.createComponent(LeaderboardComponent);
    const page: HTMLElement = fixture.nativeElement;
    const rows = () =>
      [...page.querySelectorAll('tbody tr')].map((row) =>
        [...row.querySelectorAll('td:first-child, .break-all')].map((cell) =>
          cell.textContent!.trim(),
        ),
      );
    const choose = async (text: string) => {
      [...page.querySelectorAll('button')].find((b) => b.textContent!.trim() === text)!.click();
      await fixture.whenStable();
    };
    await fixture.whenStable();
    expect(rows().map(([rank]) => rank)).toEqual(['1', '1', '1']);

    await choose('All time');
    expect(rows().map(([rank, name]) => `${rank} ${name}`)).toEqual(['1 jonas', '2 mira', '2 fee']);

    await choose('Channel points');
    expect(rows()[0][1]).toBe('fee');
  });
});
