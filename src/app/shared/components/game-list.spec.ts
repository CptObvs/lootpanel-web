import { TestBed } from '@angular/core/testing';
import { InstancesService } from '../instances.service';
import type { FoundGame } from '../miner-types';
import { GameList } from './game-list';

describe('GameList', () => {
  const game = (id: number, changes: Partial<FoundGame> = {}) =>
    ({
      instance_id: 'a',
      title: `Game ${id}`,
      store: 'prime',
      state: 'claimed',
      detail: '',
      time: `2026-01-${id + 10}T00:00:00Z`,
      code: null,
      redeemed: false,
      ...changes,
    }) as FoundGame;

  async function show(games: FoundGame[]) {
    TestBed.configureTestingModule({
      providers: [{ provide: InstancesService, useValue: {} }],
    });
    const fixture = TestBed.createComponent(GameList);
    fixture.componentRef.setInput('games', games);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    return { fixture, page, titles: () => page.querySelectorAll('h3').length };
  }

  it('starts with the newest games and shows all of them on request', async () => {
    const { fixture, page, titles } = await show(Array.from({ length: 9 }, (_, id) => game(id)));
    expect(titles()).toBe(8);
    expect(page.querySelector('h3')?.textContent).toContain('Game 8');
    // Everything was claimed, so there is nothing to filter.
    expect(page.querySelector('.segments')).toBeNull();

    page.querySelector<HTMLButtonElement>('h2 + button')!.click();
    await fixture.whenStable();
    expect(titles()).toBe(9);
    const search = page.querySelector<HTMLInputElement>('input[type=search]')!;
    search.value = 'Game 3';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(titles()).toBe(1);

    // The short list has no search field, so nothing may stay hidden.
    page.querySelector<HTMLButtonElement>('h2 + button')!.click();
    await fixture.whenStable();
    expect(titles()).toBe(8);
  });

  it('keeps the filter for codes after the last one has been redeemed', async () => {
    const { fixture, page, titles } = await show([game(1, { code: 'ABC' }), game(2)]);
    const filters = () => [...page.querySelectorAll<HTMLButtonElement>('.segments button')];
    filters()[1].click();
    await fixture.whenStable();
    expect(titles()).toBe(1);

    fixture.componentRef.setInput('games', [game(1, { code: 'ABC', redeemed: true }), game(2)]);
    await fixture.whenStable();
    expect(titles()).toBe(0);
    expect(filters()[1].getAttribute('aria-pressed')).toBe('true');
  });
});
