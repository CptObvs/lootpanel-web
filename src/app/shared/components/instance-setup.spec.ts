import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { InstanceList } from '../instance-list';
import type { Instance } from '../miner-types';
import { InstanceSetup } from './instance-setup';

describe('InstanceSetup', () => {
  const show = (store_logins: Instance['store_logins']) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { currentUser: () => ({ id: 'u' }) } },
        { provide: InstanceList, useValue: {} },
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
    } as Instance);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('explains the login until the user is logged in to every store', () => {
    const steps = show([{ store: 'prime', state: 'signed_in' }]);
    expect(steps.querySelectorAll('li').length).toBeGreaterThan(1);
    expect(steps.querySelector('a')).not.toBeNull();
    TestBed.resetTestingModule();
    const done = show([
      { store: 'prime', state: 'signed_in' },
      { store: 'gog', state: 'not_needed' },
    ]);
    expect(done.children.length).toBe(0);
  });
});
