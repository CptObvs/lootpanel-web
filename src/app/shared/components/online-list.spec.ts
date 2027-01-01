import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { InstancesService, type OnlineUser, type ServerUpdate } from '../instances.service';
import { OnlineUsers } from '../online-users';
import { ToastService } from '../toast.service';
import { OnlineList } from './online-list';

const user = (name: string): OnlineUser => ({
  user_id: `id of ${name}`,
  username: name,
  flair: null,
  name_color: null,
});

describe('OnlineList', () => {
  it('shows the others and sends them a picture', async () => {
    const events = new Subject<ServerUpdate>();
    const cheer = vi.fn(async () => undefined);
    const toast = { cheer: vi.fn(), showError: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        OnlineUsers,
        { provide: InstancesService, useValue: { events$: events, cheer } },
        { provide: ToastService, useValue: toast },
        { provide: AuthService, useValue: { currentUser: () => ({ id: 'id of mira' }) } },
      ],
    });
    const list = TestBed.createComponent(OnlineList);
    const element: HTMLElement = list.nativeElement;
    const click = async (selector: string) => {
      element.querySelector<HTMLButtonElement>(selector)?.click();
      await list.whenStable();
    };

    events.next({ type: 'online', users: [user('mira')] });
    await list.whenStable();
    expect(element.textContent?.trim()).toBe('');

    events.next({ type: 'online', users: [user('mira'), user('fee')] });
    await list.whenStable();
    expect(element.querySelectorAll('li')).toHaveLength(1);
    await click('li button');
    await click('.reaction-button');
    expect(cheer).toHaveBeenCalledWith('id of fee', 'heart');

    events.next({
      type: 'cheer',
      cheer: { user_id: 'id of fee', username: 'fee', reaction: 'crown' },
    });
    expect(toast.cheer).toHaveBeenCalledWith(expect.stringContaining('fee'), 'crown');
  });
});
