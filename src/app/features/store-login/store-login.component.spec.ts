import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InstanceList } from '../../shared/instance-list';
import type { Instance } from '../../shared/miner-types';
import { StoresService } from '../../shared/stores.service';
import { StoreLoginComponent } from './store-login.component';

describe('StoreLoginComponent', () => {
  const list = {
    instances: signal<Instance[]>([]),
    loading: signal(false),
    error: signal(''),
    isOwn: () => true,
    isBusy: () => false,
    openLogin: vi.fn(),
    control: vi.fn(),
    confirmLogin: vi.fn(),
  };

  beforeEach(() => {
    vi.resetAllMocks();
    list.isOwn = () => true;
    // jsdom has no dialogs.
    HTMLDialogElement.prototype.showModal ??= () => undefined;
    HTMLDialogElement.prototype.close ??= () => undefined;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: InstanceList, useValue: list },
        { provide: StoresService, useValue: {} },
      ],
    });
  });

  function show(changes: Partial<Instance>) {
    const bot = {
      id: 'bot',
      status: 'stopped',
      miner_type: 'GamesClaimer',
      stores: ['prime', 'epic'],
      store_logins: [],
      login_store: null,
      last_started_at: null,
      ...changes,
    };
    list.instances.set([bot as unknown as Instance]);
    const fixture = TestBed.createComponent(StoreLoginComponent);
    fixture.componentRef.setInput('id', 'bot');
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    return { fixture, element, main: element.querySelector('app-button button')! as HTMLElement };
  }

  it('starts with the store that needs no browser of the bot', () => {
    const { fixture, element, main } = show({});
    expect(main.textContent).toContain('Epic');
    main.click();
    fixture.detectChanges();
    expect(element.querySelector('app-store-account-login')).not.toBeNull();
    expect(list.openLogin).not.toHaveBeenCalled();
  });

  it('goes on with the browser of the bot', () => {
    const { main } = show({
      store_logins: [{ store: 'epic', state: 'signed_in', connected: true }],
    });
    main.click();
    expect(list.openLogin).toHaveBeenCalledWith('bot', 'prime');
  });

  it('offers the direct way while the browser of the bot waits', () => {
    const { fixture, element, main } = show({
      status: 'running',
      stores: ['gog'],
      store_logins: [{ store: 'gog', state: 'waiting', connected: false }],
    });
    main.click();
    fixture.detectChanges();
    expect(element.querySelector('app-store-account-login')).not.toBeNull();
  });

  it('starts a new bot after its last login, but none that was stopped', () => {
    const connect = (changes: Partial<Instance>) => {
      const { fixture } = show({ stores: ['epic'], ...changes });
      fixture.componentInstance['onConnected']('epic');
    };
    connect({ last_started_at: '2026-01-01T00:00:00Z' });
    expect(list.control).not.toHaveBeenCalled();
    connect({});
    expect(list.control).toHaveBeenCalledWith('bot', 'start');
  });
});
