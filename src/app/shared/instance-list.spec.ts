import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, Subject } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { AdminService } from './admin.service';
import { InstanceList } from './instance-list';
import { type InstanceEvent, InstancesService } from './instances.service';
import type { Instance } from './miner-types';

const bot = (id: string, status: Instance['status']) => ({ id, status }) as Instance;

describe('InstanceList', () => {
  const events = new Subject<InstanceEvent>();
  const response = new Subject<Instance>();
  let onServer: Instance[];
  let list: InstanceList;

  const statuses = () => list.instances().map(({ id, status }) => `${id} ${status}`);

  const settle = () => new Promise((resolve) => setTimeout(resolve));

  beforeEach(async () => {
    onServer = [bot('a', 'stopped')];
    TestBed.configureTestingModule({
      providers: [
        InstanceList,
        {
          provide: InstancesService,
          useValue: {
            events$: () => events,
            list: async () => onServer,
            control: () => firstValueFrom(response),
          },
        },
        { provide: AdminService, useValue: {} },
        { provide: AuthService, useValue: { can: () => false } },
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

  it('keeps an outcome that arrives before the response of its action', async () => {
    list.control('a', 'start');
    expect(list.isBusy('a')).toBe(true);
    events.next({ type: 'changed', instance: bot('a', 'running') });
    response.next(bot('a', 'starting'));
    await settle();
    expect(list.isBusy('a')).toBe(false);
    expect(statuses()).toEqual(['a running']);
  });
});
