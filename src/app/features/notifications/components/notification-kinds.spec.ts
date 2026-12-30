import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../../core/auth/auth.service';
import { InstanceList } from '../../../shared/instance-list';
import { NotificationsService } from '../notifications.service';
import { NotificationKinds } from './notification-kinds';

describe('NotificationKinds', () => {
  function render(mute: () => Promise<unknown>) {
    TestBed.configureTestingModule({
      providers: [
        { provide: NotificationsService, useValue: { muted: async () => ['games'], mute } },
        { provide: AuthService, useValue: { can: () => false } },
        { provide: InstanceList, useValue: { failures: () => 0 } },
      ],
    });
    const fixture = TestBed.createComponent(NotificationKinds);
    const boxes = () => [...(fixture.nativeElement as HTMLElement).querySelectorAll('input')];
    return { fixture, boxes };
  }

  it('sends all muted kinds and hides those of admins', async () => {
    const mute = vi.fn(async () => undefined);
    const { fixture, boxes } = render(mute);
    await fixture.whenStable();
    expect(boxes().map((box) => box.checked)).toEqual([true, true, false, true, true, true, true]);
    boxes()[3].click();
    await fixture.whenStable();
    expect(mute).toHaveBeenCalledWith(['games', 'drops']);
  });

  it('goes back when saving fails', async () => {
    const { fixture, boxes } = render(() => Promise.reject(new Error('offline')));
    await fixture.whenStable();
    boxes()[0].click();
    await fixture.whenStable();
    expect(boxes()[0].checked).toBe(true);
  });
});
