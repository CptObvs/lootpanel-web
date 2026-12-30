import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { InstanceList } from '../instance-list';
import type { Instance } from '../miner-types';
import { InstanceSetup } from './instance-setup';

describe('InstanceSetup', () => {
  const show = (store_logins: Instance['store_logins'], changes: Partial<Instance> = {}) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: InstanceList, useValue: { isOwn: () => true, isBusy: () => false } },
      ],
    });
    const fixture = TestBed.createComponent(InstanceSetup);
    fixture.componentRef.setInput('instance', {
      id: 'a',
      user_id: 'u',
      miner_type: 'GamesClaimer',
      status: 'running',
      stores: ['prime', 'gog'],
      store_logins,
      has_web_ui: true,
      last_started_at: new Date().toISOString(),
      ...changes,
    } as Instance);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('explains the login until the user is logged in to every store', () => {
    const steps = show([{ store: 'prime', state: 'signed_in', connected: false }]);
    expect(steps.querySelectorAll('li').length).toBeGreaterThan(1);
    expect(steps.querySelector('a')).not.toBeNull();
    TestBed.resetTestingModule();
    const done = show([
      { store: 'prime', state: 'signed_in', connected: false },
      { store: 'gog', state: 'not_needed', connected: false },
    ]);
    expect(done.children.length).toBe(0);
  });

  it('shows no code if Twitch does not know the name', () => {
    const points = { miner_type: 'TwitchPointsMiner', stores: [], twitch_username: 'mia' };
    const page = show([], { ...points, activation_code: 'ABC123', unknown_username: true });
    expect(page.querySelector('code')).toBeNull();
    expect(page.textContent).toContain('mia');
  });

  it('asks for a lost login instead of showing the first steps', () => {
    const drops = { miner_type: 'TwitchDropsMiner', stores: [] };
    const fresh = show([], drops);
    expect(fresh.querySelectorAll('li').length).toBe(2);
    expect(fresh.querySelector('[role=status]')).toBeNull();
    TestBed.resetTestingModule();
    const lost = show([], { ...drops, needs_login: true });
    expect(lost.querySelector('li')).toBeNull();
    expect(lost.querySelector('[role=status]')).not.toBeNull();
    expect(lost.querySelectorAll('button').length).toBe(1);
  });
});
