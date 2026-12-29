import { Service, signal } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import { loadUser } from '../api/session';
import { language, t } from '../shared/i18n/i18n';

const PATH = '/account/push/subscription';
/** Whose notifications this browser shows. */
const OWNER_KEY = 'push-user';

/** Whether this browser shows notifications: not possible, refused by the user, off or on. */
export type PushState = 'unsupported' | 'blocked' | 'off' | 'on';

/** Notifications of this browser, even while LootPanel is closed. */
@Service()
export class PushService {
  /** Undefined until it is known. */
  readonly state = signal<PushState | undefined>(undefined);

  async refresh(): Promise<void> {
    if (!('PushManager' in window && 'serviceWorker' in navigator)) {
      this.state.set('unsupported');
    } else if (Notification.permission === 'denied') {
      this.state.set('blocked');
    } else {
      this.state.set((await this.subscription()) ? 'on' : 'off');
    }
  }

  async turnOn(): Promise<void> {
    // First of all, because browsers only ask right after a click.
    if ((await Notification.requestPermission()) !== 'granted') {
      await this.refresh();
      throw new Error(t().push.blocked);
    }
    await navigator.serviceWorker.register('push.js');
    await this.subscribe();
  }

  /** Once per login or page load. A new password, a new key of the server or another language need it. */
  async sync(): Promise<void> {
    const subscription = await this.subscription();
    if (!subscription) return;
    if (localStorage.getItem(OWNER_KEY) === loadUser()?.id) return this.subscribe();
    // It was turned on by somebody else, whose session has ended without a logout.
    await subscription.unsubscribe();
    this.state.set('off');
  }

  private async subscribe(): Promise<void> {
    const { public_key } = await request(api.GET('/account/push/key'));
    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    // One with an old key of the server would not get any messages.
    if (existing && keyOf(existing) !== public_key) await existing.unsubscribe();
    // Returns the existing one, if there still is any.
    const subscription = await registration.pushManager
      .subscribe({ userVisibleOnly: true, applicationServerKey: public_key })
      .catch(() => {
        throw new Error(t().push.failed);
      });
    const { endpoint, keys } = subscription.toJSON();
    try {
      await request(
        api.PUT(PATH, {
          body: {
            endpoint: endpoint!,
            public_key: keys!['p256dh'],
            auth: keys!['auth'],
            language: language(),
          },
        }),
      );
    } catch (error) {
      await subscription.unsubscribe();
      throw error;
    }
    localStorage.setItem(OWNER_KEY, loadUser()!.id);
    this.state.set('on');
  }

  /** Whoever uses this browser next must not see the notifications. Does nothing if they are off. */
  async turnOff(): Promise<void> {
    const subscription = await this.subscription();
    if (!subscription) return;
    await subscription.unsubscribe();
    this.state.set('off');
    await request(api.DELETE(PATH, { body: { endpoint: subscription.endpoint } }));
  }

  sendTest(): Promise<unknown> {
    return request(api.POST('/account/push/test'));
  }

  private async subscription(): Promise<PushSubscription | null | undefined> {
    const registration = await navigator.serviceWorker?.getRegistration();
    return registration?.pushManager?.getSubscription();
  }
}

/** The key of the server it was made for, as the server writes it. */
const keyOf = ({ options }: PushSubscription): string =>
  btoa(String.fromCharCode(...new Uint8Array(options.applicationServerKey ?? new ArrayBuffer(0))))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
