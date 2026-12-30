import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { InstanceList } from '../instance-list';
import type { Instance } from '../miner-types';
import { InstanceNotices } from './instance-notices';

describe('InstanceNotices', () => {
  const show = (changes: Partial<Instance>) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: InstanceList, useValue: { isBusy: () => false } }],
    });
    const fixture = TestBed.createComponent(InstanceNotices);
    fixture.componentRef.setInput('instance', {
      id: 'a',
      miner_type: 'GamesClaimer',
      status: 'stopped',
      last_error: null,
      expires_at: '2026-02-01T00:00:00Z',
      last_stopped_at: '2026-01-01T00:00:00Z',
      ...changes,
    } as Instance);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    return element.querySelector('app-button')?.textContent?.trim();
  };

  it('offers a start only when the bot has not been stopped by the user', () => {
    expect(show({})).toBeUndefined();
    expect(show({ last_stopped_at: '2026-02-01T00:00:01Z' })).toBe('Start again');
    expect(show({ last_error: 'x' })).toBe('Start again');
    expect(show({ last_error: 'x', retry_at: '2026-01-01T00:01:00Z' })).toBe('Try now');
    expect(show({ last_error: 'x', miner_type: 'Old' })).toBeUndefined();
  });
});
