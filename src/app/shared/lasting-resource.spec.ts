import { TestBed } from '@angular/core/testing';
import { lastingResource } from './lasting-resource';

describe('lastingResource', () => {
  let answers: { resolve: (value: string) => void; reject: (error: Error) => void }[];
  const load = () =>
    TestBed.runInInjectionContext(() =>
      lastingResource({
        loader: () => new Promise<string>((resolve, reject) => answers.push({ resolve, reject })),
      }),
    );
  const settle = () => new Promise((resolve) => setTimeout(resolve));

  beforeEach(() => (answers = []));

  it('keeps the value when loading it again fails', async () => {
    const resource = load();
    TestBed.tick();
    answers[0].resolve('old');
    await settle();
    resource.reload();
    TestBed.tick();
    answers[1].reject(new Error('Offline'));
    await settle();
    expect([resource.value(), resource.error()]).toEqual(['old', 'Offline']);
  });

  it('ignores the answer of a load that was running before a reload', async () => {
    const resource = load();
    TestBed.tick();
    resource.reload();
    TestBed.tick();
    answers[1].resolve('new');
    answers[0].resolve('outdated');
    await settle();
    expect([resource.value(), resource.isLoading()]).toEqual(['new', false]);
  });
});
