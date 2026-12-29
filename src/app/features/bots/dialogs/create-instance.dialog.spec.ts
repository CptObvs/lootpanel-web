import { TestBed } from '@angular/core/testing';
import type { InstanceCreate } from '../../../shared/miner-types';
import { DEFAULT_STORES } from '../../../shared/stores';
import { CreateInstanceDialog } from './create-instance.dialog';

describe('CreateInstanceDialog', () => {
  const created: InstanceCreate[] = [];

  async function open(type: string, ownTypes: string[] = []) {
    // jsdom cannot open dialogs.
    HTMLDialogElement.prototype.showModal = () => {};
    created.length = 0;
    const fixture = TestBed.createComponent(CreateInstanceDialog);
    fixture.componentRef.setInput('type', type);
    fixture.componentRef.setInput('ownTypes', ownTypes);
    fixture.componentInstance.created.subscribe((body) => created.push(body));
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    return {
      page,
      submit: async () => {
        page.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
        await fixture.whenStable();
      },
    };
  }

  it('creates a claimer with the chosen stores', async () => {
    const { submit } = await open('GamesClaimer');
    await submit();
    expect(created).toEqual([{ miner_type: 'GamesClaimer', stores: DEFAULT_STORES }]);
  });

  it('needs a store', async () => {
    const { page, submit } = await open('GamesClaimer');
    page
      .querySelectorAll<HTMLInputElement>('input[type=checkbox]:checked')
      .forEach((box) => box.click());
    await submit();
    expect(created).toEqual([]);
    expect(page.querySelector('[role=alert]')).not.toBeNull();
  });

  it('tells users that one Twitch bot already claims drops', async () => {
    const hint = async (ownTypes: string[]) =>
      (await open('TwitchDropsMiner', ownTypes)).page.querySelector('[role=status]');
    expect(await hint(['TwitchPointsMiner'])).not.toBeNull();
    expect(await hint(['TwitchDropsMiner', 'KickDropsMiner'])).toBeNull();
  });

  it('needs a Twitch name to collect points, but nothing for drops', async () => {
    await (await open('TwitchPointsMiner')).submit();
    expect(created).toEqual([]);
    await (await open('KickDropsMiner')).submit();
    expect(created).toEqual([{ miner_type: 'KickDropsMiner' }]);
  });
});
