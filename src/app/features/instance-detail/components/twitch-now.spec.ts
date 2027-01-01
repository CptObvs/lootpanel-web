import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { InstanceList } from '../../../shared/instance-list';
import { InstancesService } from '../../../shared/instances.service';
import type { Instance } from '../../../shared/miner-types';
import { TwitchNow } from './twitch-now';

const bot = (id: string, miner_type: string) =>
  ({ id, miner_type, status: 'running', user_id: 'mira' }) as Instance;
const channel = (name: string, id: number) => ({ name, id, game: 'Rust', viewers: 7 });
const drop = (reward: string, minutes: number, claimed: boolean) => ({
  reward,
  minutes,
  required_minutes: 60,
  claimed,
});

describe('TwitchNow', () => {
  const watchChannel = vi.fn(async () => {});

  async function show(instance: Instance, now: object, others: Instance[] = []) {
    TestBed.configureTestingModule({
      providers: [
        { provide: InstancesService, useValue: { twitchNow: async () => now, watchChannel } },
        { provide: InstanceList, useValue: { instances: signal([instance, ...others]) } },
      ],
    });
    const fixture = TestBed.createComponent(TwitchNow);
    fixture.componentRef.setInput('instance', instance);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the next drop and lets the user choose a channel', async () => {
    const page = await show(bot('a', 'TwitchDropsMiner'), {
      watching: [channel('fee', 2)],
      channels: [channel('mira', 1)],
      chosen: false,
      campaign: {
        name: 'Week 1',
        game: 'Rust',
        ends_at: null,
        drops: [drop('Hat', 60, true), drop('Coat', 15, false)],
      },
    });
    expect(page.textContent).toContain('Next drop: Coat');
    expect(page.textContent).toContain('45m left');
    expect(page.textContent).not.toContain('Another Twitch bot');
    const select = page.querySelector('select')!;
    select.value = '1';
    select.dispatchEvent(new Event('change'));
    expect(watchChannel).toHaveBeenCalledWith('a', 1);
    select.value = '';
    select.dispatchEvent(new Event('change'));
    expect(watchChannel).toHaveBeenCalledWith('a', undefined);
  });

  it('warns when two bots share the streams, and hides when the bot tells nothing', async () => {
    const points = bot('a', 'TwitchPointsMiner');
    const drops = bot('b', 'TwitchDropsMiner');
    const now = { watching: [channel('fee', 2)], channels: [], chosen: false, campaign: null };
    expect((await show(points, now, [drops])).textContent).toContain('Another Twitch bot');
    TestBed.resetTestingModule();
    expect((await show(points, { ...now, watching: [] })).querySelector('section')).toBeNull();
  });
});
