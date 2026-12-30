import { TestBed } from '@angular/core/testing';
import { InstancesService } from '../instances.service';
import { GiveawayList } from './giveaway-list';

describe('GiveawayList', () => {
  function render(giveaways: () => Promise<unknown>) {
    TestBed.configureTestingModule({
      providers: [{ provide: InstancesService, useValue: { giveaways } }],
    });
    const fixture = TestBed.createComponent(GiveawayList);
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('lists the first games and names the source', async () => {
    const games = Array.from({ length: 12 }, (_, i) => ({
      title: `Game ${i}`,
      platforms: ['Steam'],
      worth: null,
      ends_on: null,
      url: `https://www.gamerpower.com/open/${i}`,
    }));
    const { fixture, element } = render(async () => games);
    await fixture.whenStable();
    expect(element.querySelectorAll('li').length).toBe(10);
    expect(element.querySelector('a[href="https://www.gamerpower.com"]')).not.toBeNull();
    element.querySelector('button')!.click();
    await fixture.whenStable();
    expect(element.querySelectorAll('li').length).toBe(12);
  });

  it('is hidden without an answer', async () => {
    const { fixture, element } = render(() => Promise.reject(new Error('offline')));
    await fixture.whenStable();
    expect(element.textContent.trim()).toBe('');
  });
});
