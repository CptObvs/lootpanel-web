import { Component, input, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Console } from '../../shared/console/console';
import { InstanceList } from '../../shared/instance-list';
import type { Instance } from '../../shared/miner-types';
import { InstancesService } from '../../shared/instances.service';
import { BotConsole } from './components/bot-console';
import { InstanceDetailComponent } from './instance-detail.component';

@Component({ selector: 'app-console', template: '' })
class FakeConsole {
  readonly instanceId = input('');
  readonly status = input('');
  readonly tail = input(0);
}

describe('InstanceDetailComponent', () => {
  const instances = signal<Instance[]>([]);
  const fragment = new BehaviorSubject<string | null>(null);

  async function open(changes: Partial<Instance>) {
    instances.set([
      {
        id: 'a',
        miner_type: 'old',
        status: 'stopped',
        last_error: null,
        retry_at: null,
        stores: [],
        store_logins: [],
        ...changes,
      },
    ] as Instance[]);
    const fixture = TestBed.createComponent(InstanceDetailComponent);
    fixture.componentRef.setInput('id', 'a');
    await fixture.whenStable();
    return { fixture, hasConsole: () => !!fixture.nativeElement.querySelector('app-console') };
  }

  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    fragment.next(null);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { fragment } },
        { provide: InstancesService, useValue: {} },
        { provide: AuthService, useValue: { can: () => false, currentUser: () => null } },
        {
          provide: InstanceList,
          useValue: { instances, isOwn: () => true, isBusy: () => false, ownerName: () => null },
        },
      ],
    }).overrideComponent(BotConsole, {
      remove: { imports: [Console] },
      add: { imports: [FakeConsole] },
    });
  });

  it('loads the console only when there is a reason, and keeps it open', async () => {
    const { fixture, hasConsole } = await open({});
    expect(hasConsole()).toBe(false);

    instances.update(([bot]) => [{ ...bot, last_error: 'broken' }]);
    await fixture.whenStable();
    expect(hasConsole()).toBe(true);

    instances.update(([bot]) => [{ ...bot, last_error: null }]);
    await fixture.whenStable();
    expect(hasConsole()).toBe(true);
  });

  it('opens the console for a link to it', async () => {
    fragment.next('console');
    const { hasConsole } = await open({});
    expect(hasConsole()).toBe(true);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it('opens the console of a broken bot again for a link to it', async () => {
    const { fixture, hasConsole } = await open({ last_error: 'broken' });
    const box: HTMLDetailsElement = fixture.nativeElement.querySelector('details');
    box.open = false;
    box.dispatchEvent(new Event('toggle'));
    await fixture.whenStable();
    expect(hasConsole()).toBe(false);

    fragment.next('console');
    await fixture.whenStable();
    expect(hasConsole()).toBe(true);
  });
});
