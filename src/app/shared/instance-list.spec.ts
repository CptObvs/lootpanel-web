import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, Subject } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { AdminService } from './admin.service';
import { InstanceList } from './instance-list';
import { type ServerUpdate, InstancesService } from './instances.service';
import type { Instance } from './miner-types';
import { ToastService } from './toast.service';

const bot = (id: string, status: Instance['status']) => ({ id, status }) as Instance;

describe('InstanceList', () => {
  const events = new Subject<ServerUpdate>();
  const response = new Subject<Instance>();
  const update = vi.fn(async (id: string, changes: object) => ({
    ...bot(id, 'running'),
    ...changes,
  }));
  let onServer: Instance[];
  let answer: () => Promise<Instance[]>;
  let list: InstanceList;

  const statuses = () => list.instances().map(({ id, status }) => `${id} ${status}`);

  const settle = () => new Promise((resolve) => setTimeout(resolve));

  beforeEach(async () => {
    onServer = [bot('a', 'stopped')];
    answer = async () => onServer;
    TestBed.configureTestingModule({
      providers: [
        InstanceList,
        {
          provide: InstancesService,
          useValue: {
            events$: events,
            list: () => answer(),
            control: () => firstValueFrom(response),
            update,
          },
        },
        { provide: AdminService, useValue: {} },
        { provide: AuthService, useValue: { can: () => false, currentUser: () => ({ id: 'me' }) } },
      ],
    });
    list = TestBed.inject(InstanceList);
    await settle();
  });

  it('follows events and loads the list again after a reconnect', async () => {
    events.next({ type: 'changed', instance: bot('a', 'running') });
    events.next({ type: 'changed', instance: bot('b', 'stopped') });
    expect(statuses()).toEqual(['a running', 'b stopped']);
    events.next({ type: 'deleted', id: 'b' });
    expect(statuses()).toEqual(['a running']);

    onServer = [bot('c', 'running')];
    events.next({ type: 'connected' });
    await settle();
    expect(statuses()).toEqual(['c running']);
  });

  it('separates the own bots from those of others', () => {
    events.next({ type: 'changed', instance: { ...bot('b', 'running'), user_id: 'me' } });
    events.next({ type: 'changed', instance: { ...bot('c', 'running'), user_id: 'lena' } });
    expect(list.own().map(({ id }) => id)).toEqual(['b']);
    expect(list.instances()).toHaveLength(3);
  });

  it('keeps an outcome that arrives before the response of its action', async () => {
    list.control('a', 'start');
    expect(list.isBusy('a')).toBe(true);
    events.next({ type: 'changed', instance: bot('a', 'running') });
    response.next(bot('a', 'starting'));
    await settle();
    expect(list.isBusy('a')).toBe(false);
    expect(statuses()).toEqual(['a running']);
  });

  it('puts a removed entry back into the list as it is then', async () => {
    const { toasts } = TestBed.inject(ToastService);
    const undos = () => toasts().flatMap((toast) => toast.undo ?? []);
    const before = { ...bot('a', 'running'), games: ['x', 'y', 'z'] };
    list.removeEntry(before, 'games', 'z');
    await settle();
    list.removeEntry(before, 'games', 'y');
    await settle();
    expect(undos()).toHaveLength(1);
    events.next({ type: 'changed', instance: { ...before, games: ['x', 'new'] } });
    undos()[0]();
    await settle();
    expect(update).toHaveBeenLastCalledWith('a', { games: ['x', 'y', 'new'] });
    expect(undos()).toEqual([]);
  });

  it('keeps events that arrive while the list is loading', async () => {
    let send!: (list: Instance[]) => void;
    answer = () => new Promise((resolve) => (send = resolve));
    events.next({ type: 'changed', instance: bot('b', 'stopped') });
    events.next({ type: 'changed', instance: bot('c', 'stopped') });
    list.reload();
    events.next({ type: 'changed', instance: bot('a', 'running') });
    events.next({ type: 'deleted', id: 'b' });
    events.next({ type: 'changed', instance: bot('d', 'starting') });
    send([bot('a', 'stopped'), bot('b', 'stopped'), bot('c', 'running')]);
    await settle();
    expect(statuses()).toEqual(['a running', 'c running', 'd starting']);
  });
});
