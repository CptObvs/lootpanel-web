import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { InstancesService } from './instances.service';
import { injectFreeGames } from './results';

describe('injectFreeGames', () => {
  it('shows the results of the others when one bot fails', async () => {
    const broken = new Set(['b']);
    const freeGames = async (id: string) => {
      if (broken.has(id)) throw new Error('unreadable');
      return { accounts: [], games: [{ title: id }] };
    };
    TestBed.configureTestingModule({
      providers: [{ provide: InstancesService, useValue: { freeGames } }],
    });
    const loot = TestBed.runInInjectionContext(() => injectFreeGames(signal(['a', 'b'])));
    const titles = () => loot.games().map(({ title }) => title);
    await vi.waitFor(() => expect(titles()).toEqual(['a']));
    expect(loot.error()).toBe('unreadable');

    broken.clear();
    loot.reload();
    await vi.waitFor(() => expect(titles()).toEqual(['a', 'b']));
    expect(loot.error()).toBe('');

    broken.add('a');
    loot.reload();
    await vi.waitFor(() => expect(loot.error()).toBe('unreadable'));
    expect(titles()).toEqual(['a', 'b']);
  });
});
