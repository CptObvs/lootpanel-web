import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/request';
import type { GameStore } from '../miner-types';
import { StoresService } from '../stores.service';
import { StoreAccountLogin } from './store-account-login';

const REDIRECT = 'https://store.test/success?origin=client';

describe('StoreAccountLogin', () => {
  const service = { startLogin: vi.fn(), finishLogin: vi.fn(), checkLogin: vi.fn() };

  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom has no dialogs.
    HTMLDialogElement.prototype.showModal ??= () => undefined;
    HTMLDialogElement.prototype.close ??= () => undefined;
    TestBed.configureTestingModule({ providers: [{ provide: StoresService, useValue: service }] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  async function open(store: GameStore, redirect: string | null) {
    service.startLogin.mockResolvedValue({ url: 'https://store.test/login', redirect });
    const fixture = TestBed.createComponent(StoreAccountLogin);
    fixture.componentRef.setInput('instanceId', 'bot');
    fixture.componentRef.setInput('store', store);
    const connected = vi.fn();
    fixture.componentInstance.connected.subscribe(connected);
    const wait = async (ms = 0) => {
      await vi.advanceTimersByTimeAsync(ms);
      fixture.detectChanges();
    };
    await wait();
    const element: HTMLElement = fixture.nativeElement;
    expect(service.startLogin).not.toHaveBeenCalled();
    element.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
    await wait();
    await wait();
    return { element, connected, wait };
  }

  it('connects once the user has confirmed at the store', async () => {
    const { element, connected, wait } = await open('epic', null);
    const link = element.querySelector('a')!;
    link.addEventListener('click', (event) => event.preventDefault());
    service.checkLogin.mockResolvedValue({ connected: false, url: 'https://store.test/next' });
    link.click();
    await wait(3_000);
    expect(service.checkLogin).toHaveBeenCalledWith('bot', 'epic');
    expect(connected).not.toHaveBeenCalled();

    service.checkLogin.mockRejectedValue(new Error('offline'));
    await wait(3_000);
    expect(element.querySelector('[role=alert]')).toBeNull();

    service.checkLogin.mockResolvedValue({ connected: true, url: '' });
    await wait(3_000);
    expect(connected).toHaveBeenCalledOnce();
  });

  it('shows the code for the Steam app, also after Steam has replaced it', async () => {
    const { element, connected, wait } = await open('steam', null);
    const code = () => element.querySelector('app-qr-code')!.innerHTML;
    const first = code();
    service.checkLogin.mockResolvedValue({ connected: false, url: 'https://s.team/q/1/2' });
    await wait(3_000);
    await wait();
    expect(code()).not.toBe(first);
    expect(element.querySelector('a')!.href).toBe('https://s.team/q/1/2');
    service.checkLogin.mockResolvedValue({ connected: true, url: '' });
    await wait(3_000);
    expect(connected).toHaveBeenCalledOnce();
  });

  it('offers a new login when the old one has ended', async () => {
    const { element, wait } = await open('epic', null);
    const link = element.querySelector('a')!;
    link.addEventListener('click', (event) => event.preventDefault());
    service.checkLogin.mockRejectedValueOnce(new ApiError('Refused', 502));
    service.checkLogin.mockResolvedValue({ connected: false, url: 'https://store.test/next' });
    link.click();
    await wait(3_000);
    await wait(9_000);
    expect(element.querySelector('[role=alert]')?.textContent).toBe('Refused');
    expect(service.startLogin).toHaveBeenCalledTimes(2);

    element.querySelector('a')!.addEventListener('click', (event) => event.preventDefault());
    element.querySelector('a')!.click();
    await wait();
    expect(element.querySelector('[role=alert]')).toBeNull();
  });

  it('connects as soon as the right address is pasted', async () => {
    const { element, connected, wait } = await open('gog', REDIRECT);
    service.finishLogin.mockResolvedValue(undefined);
    const field = element.querySelector<HTMLInputElement>('#store-address')!;
    const paste = (address: string) => {
      field.value = address;
      field.dispatchEvent(new Event('input'));
    };
    paste('https://elsewhere.test/?code=1');
    paste(REDIRECT);
    expect(service.finishLogin).not.toHaveBeenCalled();
    paste(`${REDIRECT}&code=1`);
    await wait();
    expect(service.finishLogin).toHaveBeenCalledWith('bot', 'gog', `${REDIRECT}&code=1`);
    expect(connected).toHaveBeenCalledOnce();
  });
});
