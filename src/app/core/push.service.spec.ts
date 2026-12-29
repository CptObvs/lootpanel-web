import { TestBed } from '@angular/core/testing';
import { api } from '../api/client';
import { PushService } from './push.service';

const SERVER_KEY = 'BP4z';

describe('PushService', () => {
  let existing: ReturnType<typeof subscription> | null;
  const put = vi.fn();

  const subscription = (key: string) => ({
    options: { applicationServerKey: Uint8Array.from(atob(key), (c) => c.charCodeAt(0)).buffer },
    unsubscribe: vi.fn(async () => (existing = null)),
    toJSON: () => ({ endpoint: 'https://push', keys: { p256dh: 'p', auth: 'a' } }),
  });

  beforeEach(() => {
    const pushManager = {
      getSubscription: async () => existing,
      subscribe: async () => (existing ??= subscription(SERVER_KEY)),
    };
    const serviceWorker = {
      getRegistration: async () => ({ pushManager }),
      ready: Promise.resolve({ pushManager }),
    };
    vi.stubGlobal('navigator', { language: 'de', serviceWorker });
    vi.spyOn(api, 'GET').mockResolvedValue({
      data: { public_key: SERVER_KEY },
      response: new Response(),
    } as never);
    put.mockReset().mockResolvedValue({ response: new Response(null, { status: 204 }) });
    vi.spyOn(api, 'PUT').mockImplementation(put);
    localStorage.setItem('user', JSON.stringify({ id: 'anna' }));
    localStorage.setItem('push-user', 'anna');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('registers the browser again, with a new subscription for another key', async () => {
    const push = TestBed.inject(PushService);
    const current = (existing = subscription(SERVER_KEY));
    await push.sync();
    expect(current.unsubscribe).not.toHaveBeenCalled();
    expect(put).toHaveBeenCalledTimes(1);

    const old = (existing = subscription('AAAA'));
    await push.sync();
    expect(old.unsubscribe).toHaveBeenCalled();
    expect(existing).not.toBe(old);
    expect(put).toHaveBeenCalledTimes(2);
    expect(push.state()).toBe('on');
  });

  it('turns itself off for another user', async () => {
    const push = TestBed.inject(PushService);
    const old = (existing = subscription(SERVER_KEY));
    localStorage.setItem('push-user', 'ben');
    await push.sync();
    expect(old.unsubscribe).toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
    expect(push.state()).toBe('off');
  });
});
