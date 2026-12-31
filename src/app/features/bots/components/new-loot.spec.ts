import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { t } from '../../../shared/i18n/i18n';
import { InstanceList } from '../../../shared/instance-list';
import { InstancesService } from '../../../shared/instances.service';
import { NewLoot } from './new-loot';

const game = (title: string, day: number, values = {}) => ({
  title,
  state: 'claimed',
  store: 'epic',
  time: `2026-01-0${day}T00:00:00Z`,
  cover_url: null,
  ...values,
});

describe('NewLoot', () => {
  async function render(games: unknown[]) {
    const freeGames = vi.fn(async () => ({ accounts: [], games }));
    TestBed.resetTestingModule().configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: InstancesService, useValue: { freeGames } },
        { provide: AuthService, useValue: { currentUser: () => ({ id: 'me' }) } },
        {
          provide: InstanceList,
          useValue: {
            loading: signal(false),
            own: signal([
              { id: 'a', miner_type: 'GamesClaimer' },
              { id: 'b', miner_type: 'KickDropsMiner' },
            ]),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(NewLoot);
    await fixture.whenStable();
    expect(freeGames.mock.calls).toEqual([['a']]);
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  beforeEach(() => localStorage.clear());

  it('unpacks once what is new since the last visit', async () => {
    const old = [game('Old', 1)];
    expect((await render(old)).page.textContent.trim()).toBe('');

    const many = [2, 3, 4, 5, 6, 7, 8].map((day) => game(`New ${day}`, day));
    const all = [...old, ...many, game('Failed', 9, { state: 'open' })];
    all[7] = game('New 8', 8, { code: 'SECRET', redeemed: false });
    const { fixture, page } = await render(all);
    expect(page.textContent).toContain(t().unpack.title(7));
    page.querySelector('button')!.click();
    await fixture.whenStable();
    expect(page.querySelectorAll('li').length).toBe(6);
    expect(page.querySelector('li')!.textContent).toContain('New 8');
    expect(page.textContent).toContain(t().unpack.code);
    expect(page.textContent).not.toContain('SECRET');
    expect(page.textContent).toContain(t().unpack.more(1));

    expect((await render(all)).page.textContent.trim()).toBe('');
  });
});
