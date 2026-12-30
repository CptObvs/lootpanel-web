import { TestBed } from '@angular/core/testing';
import { InstancesService } from '../../../shared/instances.service';
import type { StreamerPoints } from '../../../shared/miner-types';
import { PointsGoalDialog } from './points-goal-dialog';
import { PointsGoals } from './points-goals';

const streamer = (name: string, goal: StreamerPoints['goal'], points = 0) =>
  ({ name, goal, points }) as StreamerPoints;

describe('PointsGoals', () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= () => {};
    HTMLDialogElement.prototype.close ??= () => {};
  });

  function create<T>(component: new () => T, service: Partial<InstancesService>, list: object[]) {
    TestBed.configureTestingModule({
      providers: [{ provide: InstancesService, useValue: service }],
    });
    const fixture = TestBed.createComponent(component);
    fixture.componentRef.setInput('botId', 'bot');
    fixture.componentRef.setInput('streamers', list);
    return fixture;
  }

  it('shows how far the user is', () => {
    const fixture = create(PointsGoals, {}, [
      streamer('mira', { title: 'Song', cost: 5000, days_left: 3 }, 1250),
      streamer('fee', { title: null, cost: 100, days_left: null }, 120),
      streamer('jonas', null),
    ]);
    fixture.detectChanges();
    const rows = [...(fixture.nativeElement as HTMLElement).querySelectorAll('li')];
    expect(rows.map((row) => row.textContent?.includes('Enough!'))).toEqual([false, true]);
    expect(rows[0].textContent).toContain('about 3 more days');
    expect(rows[0].querySelector<HTMLElement>('.progress > div')?.style.width).toBe('25%');
  });

  it('saves a reward of the channel or a number of points', async () => {
    const setGoal = vi.fn(() => Promise.resolve());
    const rewards = (_: string, name: string) =>
      Promise.resolve([{ title: `Song of ${name}`, cost: 500 }]);
    const fixture = create(PointsGoalDialog, { setGoal, rewards }, [
      streamer('mira', { title: 'Song', cost: 5000, days_left: 3 }),
      streamer('jonas', null),
    ]);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const submit = () => element.querySelector('form')!.dispatchEvent(new Event('submit'));
    expect(element.textContent).toContain('Song of jonas');

    submit();
    expect(setGoal).not.toHaveBeenCalled();
    element.querySelector<HTMLInputElement>('input[type=radio]')!.click();
    submit();
    expect(setGoal).toHaveBeenLastCalledWith('bot', 'jonas', { title: 'Song of jonas', cost: 500 });
    await fixture.whenStable();

    const amount = element.querySelector<HTMLInputElement>('input[type=number]')!;
    amount.value = '700';
    amount.dispatchEvent(new Event('input'));
    submit();
    expect(setGoal).toHaveBeenLastCalledWith('bot', 'jonas', { cost: 700 });
  });
});
