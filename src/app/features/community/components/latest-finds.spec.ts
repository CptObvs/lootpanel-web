import { TestBed } from '@angular/core/testing';
import { t } from '../../../shared/i18n/i18n';
import { InstancesService } from '../../../shared/instances.service';
import { LatestFinds } from './latest-finds';

describe('LatestFinds', () => {
  it('names the game, its store and who has it', async () => {
    const find = { title: 'Celeste', store: 'epic', cover_url: '', time: '2026-01-01T00:00:00Z' };
    const latestFinds = async () => [{ ...find, owners: ['mira', 'jonas', 'lena', 'kai'] }];
    TestBed.configureTestingModule({
      providers: [{ provide: InstancesService, useValue: { latestFinds } }],
    });
    const fixture = TestBed.createComponent(LatestFinds);
    await fixture.whenStable();
    const text = fixture.nativeElement.querySelector('li').textContent;
    expect(text).toContain('Celeste');
    expect(text).toContain('Epic Games');
    expect(text).toContain(t().community.names(['mira', 'jonas', 'lena', 'kai']));
    expect(text).not.toContain('kai');
  });
});
