import { TestBed } from '@angular/core/testing';
import { InstancesService } from '../../../shared/instances.service';
import { DailyLock } from './daily-lock';

describe('DailyLock', () => {
  it('guesses with the keyboard', async () => {
    const lock = { day: '2026-01-01', status: 'playing', guesses: [], code: null, others: [] };
    const guessLock = vi.fn(async () => lock);
    const api = { lock: async () => lock, guessLock };
    TestBed.configureTestingModule({ providers: [{ provide: InstancesService, useValue: api }] });
    const fixture = TestBed.createComponent(DailyLock);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    for (const key of ['1', '7', '6', 'Backspace', '2', '3', '6', '5']) {
      page.dispatchEvent(new KeyboardEvent('keydown', { key }));
    }
    await fixture.whenStable();
    [...page.querySelectorAll('button')]
      .find((button) => button.textContent!.trim() === 'Try')!
      .click();
    await fixture.whenStable();
    expect(guessLock).toHaveBeenCalledWith('2026-01-01', '0125');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Coin');
  });
});
