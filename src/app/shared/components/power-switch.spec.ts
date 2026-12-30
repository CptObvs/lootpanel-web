import { TestBed } from '@angular/core/testing';
import { InstanceList } from '../instance-list';
import type { Instance } from '../miner-types';
import { PowerSwitch } from './power-switch';

describe('PowerSwitch', () => {
  const control = vi.fn();
  const show = (changes: Partial<Instance>) => {
    TestBed.resetTestingModule();
    control.mockClear();
    TestBed.configureTestingModule({
      providers: [{ provide: InstanceList, useValue: { isBusy: () => false, control } }],
    });
    const fixture = TestBed.createComponent(PowerSwitch);
    fixture.componentRef.setInput('instance', {
      id: 'a',
      miner_type: 'GamesClaimer',
      stores: [],
      store_logins: [],
      ...changes,
    } as unknown as Instance);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    button.click();
    return [button.ariaChecked ?? button.getAttribute('aria-checked'), control.mock.calls[0]?.[1]];
  };

  it.each<[string, Partial<Instance>, string, string | undefined]>([
    ['off', { status: 'stopped' }, 'false', 'start'],
    ['on', { status: 'running' }, 'true', 'stop'],
    ['crashing', { status: 'running', crashing: true }, 'true', 'stop'],
    ['waiting for drops', { status: 'stopped', waits_for_drops: true }, 'true', 'stop'],
    ['about to retry', { status: 'stopped', retry_at: '2030-01-01' }, 'true', 'stop'],
    ['starting', { status: 'starting' }, 'true', undefined],
    ['stopping', { status: 'stopping' }, 'true', undefined],
  ])('is right while the bot is %s', (_, changes, checked, action) => {
    expect(show(changes)).toEqual([checked, action]);
  });
});
