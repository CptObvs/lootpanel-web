import { TestBed } from '@angular/core/testing';
import { t } from '../i18n/i18n';
import { ShopService } from '../shop.service';
import { GameField } from './game-field';

const FERRY = { store: 'gog', title: 'Star Ferry', url: 'https://www.gog.com/game/star_ferry' };

describe('GameField', () => {
  async function render(searchGames: (text: string) => Promise<unknown>) {
    TestBed.configureTestingModule({
      providers: [{ provide: ShopService, useValue: { searchGames } }],
    });
    const fixture = TestBed.createComponent(GameField);
    fixture.componentRef.setInput('fieldId', 'name');
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const type = async (text: string) => {
      const field = element.querySelector('input')!;
      field.value = text;
      field.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    return { field: fixture.componentInstance, fixture, element, type };
  }

  it('links a chosen game until the name changes', async () => {
    const search = vi.fn(async () => [FERRY]);
    const { field, fixture, element, type } = await render(search);
    for (const text of ['s', 'st', 'star']) await type(text);
    await vi.waitFor(() => expect(element.querySelector('li')).not.toBeNull());
    expect(search.mock.calls).toEqual([['star']]);
    element.querySelector<HTMLElement>('li button')!.click();
    await fixture.whenStable();
    expect(field.title()).toBe('Star Ferry');
    expect(field.game()).toEqual(FERRY);
    expect(element.querySelector('a')!.href).toBe(FERRY.url);
    expect(element.textContent).toContain(t().shop.linkedTo('GOG'));

    await type('Star Ferry 2');
    expect(field.game()).toBeNull();
    expect(element.querySelector('a')).toBeNull();
  });

  it('takes any name when the search fails', async () => {
    const search = vi.fn(() => Promise.reject(new Error('offline')));
    const { field, element, type } = await render(search);
    await type('Something else');
    await vi.waitFor(() => expect(search).toHaveBeenCalled());
    expect(field.title()).toBe('Something else');
    expect(element.querySelector('li')).toBeNull();
  });
});
