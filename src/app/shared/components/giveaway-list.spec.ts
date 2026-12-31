import { TestBed } from '@angular/core/testing';
import { t } from '../i18n/i18n';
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
      kind: 'game',
      platforms: ['Steam'],
      worth: null,
      ends_on: null,
      url: `https://www.gamerpower.com/open/${i}`,
    }));
    const extra = { ...games[0], title: 'Hat', kind: 'extra' };
    const { fixture, element } = render(async () => [...games, extra]);
    const click = async (text: string) => {
      const buttons = [...element.querySelectorAll('button')];
      buttons.find((button) => button.textContent.includes(text))!.click();
      await fixture.whenStable();
    };
    await fixture.whenStable();
    expect(element.querySelectorAll('li').length).toBe(10);
    expect(element.querySelector('a[href="https://www.gamerpower.com"]')).not.toBeNull();
    await click(t().games.showAll(12));
    expect(element.querySelectorAll('li').length).toBe(12);
    await click(t().giveaways.kinds.extra);
    expect(element.querySelector('li')!.textContent).toContain('Hat');
  });

  it('puts what ends soon first and what the user has last', async () => {
    const day = (days: number) => new Date(Date.now() + days * 86_400_000).toLocaleDateString('sv');
    const games = [
      ['Sometime', null],
      ['Owned: One!', day(0)],
      ['Later', day(9)],
      ['Tomorrow', day(1)],
      ['Today', day(0)],
    ].map(([title, ends_on]) => ({ title, ends_on, kind: 'game', platforms: [], url: title }));
    const { fixture, element } = render(async () => games);
    fixture.componentRef.setInput('games', [
      { title: 'owned one', store: 'gog', state: 'claimed' },
      { title: 'Later', store: 'epic', state: 'open' },
    ]);
    await fixture.whenStable();
    const rows = [...element.querySelectorAll('li')].map((row) => row.textContent);
    ['Today', 'Tomorrow', 'Later', 'Sometime', 'Owned: One!'].forEach((title, index) =>
      expect(rows[index]).toContain(title),
    );
    expect(rows[0]).toContain(t().giveaways.lastDay);
    expect(rows[1]).toContain(t().giveaways.untilTomorrow);
    expect(rows[4]).toContain(t().giveaways.ownedAt('GOG'));
  });

  it('is hidden without an answer', async () => {
    const { fixture, element } = render(() => Promise.reject(new Error('offline')));
    await fixture.whenStable();
    expect(element.textContent.trim()).toBe('');
  });
});
