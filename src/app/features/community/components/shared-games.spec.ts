import { TestBed } from '@angular/core/testing';
import { InstancesService, type SharedGame } from '../../../shared/instances.service';
import { SharedGames } from './shared-games';

describe('SharedGames', () => {
  async function show(games: SharedGame[]): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [{ provide: InstancesService, useValue: { sharedGames: async () => games } }],
    });
    const fixture = TestBed.createComponent(SharedGames);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  it('names the games and who has them', async () => {
    const page = await show([{ title: 'Overcooked! 2', owners: ['jonas', 'mira'] }]);
    expect(page.querySelector('li')!.textContent).toBe('Overcooked! 2jonas, mira');
  });

  it('shows nothing without games', async () => {
    expect((await show([])).children).toHaveLength(0);
  });
});
