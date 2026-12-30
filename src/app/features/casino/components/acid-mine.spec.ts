import { TestBed } from '@angular/core/testing';
import { CasinoService } from '../../../shared/casino.service';
import { AcidMine } from './acid-mine';

describe('AcidMine', () => {
  async function open(coins: number, visit: object, next?: object) {
    const service = { acidMine: async () => visit, turnStone: vi.fn(async () => next) };
    TestBed.configureTestingModule({ providers: [{ provide: CasinoService, useValue: service }] });
    const fixture = TestBed.createComponent(AcidMine);
    fixture.componentRef.setInput('coins', coins);
    await fixture.whenStable();
    return { fixture, service, page: fixture.nativeElement as HTMLElement };
  }

  const base = { loot: 0, limit: 10, opens_at: null };

  it('lets only those in who have nearly nothing', async () => {
    const outside = { ...base, stones: [], over: true, burned: false };
    const enter = (page: HTMLElement) => page.querySelector<HTMLButtonElement>('app-button button');
    expect(enter((await open(9, outside)).page)?.disabled).toBe(false);
    TestBed.resetTestingModule();
    expect(enter((await open(10, outside)).page)?.disabled).toBe(true);
  });

  it('shows in the end which stones the user turned', async () => {
    const before = { ...base, stones: [3, null, null], over: false, burned: false, loot: 3 };
    const after = { ...base, stones: [3, 0, 5], over: true, burned: true, loot: 5 };
    const { fixture, service, page } = await open(3, before, after);
    page.querySelector<HTMLElement>('.dig-closed')!.click();
    await fixture.whenStable();
    expect(service.turnStone).toHaveBeenCalledWith(1);
    const stones = [...page.querySelectorAll('.aspect-square')];
    expect(stones.map((stone) => stone.classList.contains('opacity-40'))).toEqual([
      false,
      false,
      true,
    ]);
  });
});
