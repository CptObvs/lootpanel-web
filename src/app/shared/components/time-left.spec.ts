import { TestBed } from '@angular/core/testing';
import { HOUR_MS, MINUTE_MS } from '../dates';
import { InstanceList } from '../instance-list';
import type { Instance } from '../miner-types';
import { TimeLeft } from './time-left';

describe('TimeLeft', () => {
  const control = vi.fn();
  const show = (status: Instance['status'], hours: number | null) => {
    TestBed.configureTestingModule({
      providers: [{ provide: InstanceList, useValue: { isBusy: () => false, control } }],
    });
    const fixture = TestBed.createComponent(TimeLeft);
    const expires_at = hours && new Date(Date.now() + hours * HOUR_MS + MINUTE_MS).toISOString();
    fixture.componentRef.setInput('instance', {
      id: 'a',
      status,
      expires_at,
      last_stopped_at: new Date().toISOString(),
    } as Instance);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('offers more time shortly before the end', () => {
    const element = show('running', 50);
    expect(element.textContent).toContain('2d 2h');
    element.querySelector('button')!.click();
    expect(control).toHaveBeenCalledWith('a', 'extend');
  });

  it('only shows the time before that, and nothing without an end', () => {
    expect(show('running', 24 * 20).querySelector('button')).toBeNull();
    TestBed.resetTestingModule();
    expect(show('running', null).textContent).toBe('');
    TestBed.resetTestingModule();
    expect(show('stopped', 5).textContent).toBe('');
    TestBed.resetTestingModule();
    expect(show('stopped', -5).textContent).toContain('Runtime over');
  });
});
