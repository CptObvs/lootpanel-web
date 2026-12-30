import { attentionFirst, summarize } from './attention';
import { displayedStatus } from './instance-status';
import type { Instance } from './miner-types';

const bot = (changes: Partial<Instance>) =>
  ({
    status: 'running',
    last_error: null,
    retry_at: null,
    activation_code: null,
    kick_login: null,
    needs_login: false,
    login_store: null,
    store_logins: [],
    ...changes,
  }) as Instance;

describe('summarize', () => {
  const show = (...bots: Partial<Instance>[]) => {
    const { attention, state } = summarize(bots.map(bot));
    return [state, attention];
  };

  it('counts the bots that are switched on, also those that start by themselves', () => {
    expect(show({}, {})).toEqual(['2 of 2 active', '']);
    expect(show({}, { status: 'stopped' })).toEqual(['1 of 2 active', '']);
    expect(show({ status: 'stopped', waits_for_drops: true })).toEqual(['1 of 1 active', '']);
    expect(show({ status: 'stopped', last_error: 'x', retry_at: '2026-01-01T00:00:00Z' })).toEqual([
      '1 of 1 active',
      '',
    ]);
  });

  it('counts the bots that need the user', () => {
    expect(show({ activation_code: 'ABC' }, { status: 'stopped', last_error: 'x' })).toEqual([
      '1 of 2 active',
      '2 bots need you',
    ]);
    const kick_login = {
      signed_in: false,
      url: null,
      code: null,
      expires_at: null,
      token_failed: false,
    };
    for (const changes of [
      { store_logins: [{ store: 'gog', state: 'waiting' }] },
      { store_logins: [{ store: 'epic', state: 'captcha' }] },
      { login_store: 'steam' },
      { kick_login },
      { needs_login: true },
      { crashing: true },
    ] as Partial<Instance>[]) {
      expect(show(changes)).toEqual(['1 of 1 active', '1 bot needs you']);
    }
  });
});

describe('attentionFirst', () => {
  it('moves only the bots that need the user', () => {
    const bots = ['a', 'b', 'c'].map((id) => bot({ id, crashing: id === 'c' }));
    expect(attentionFirst(bots).map(({ id }) => id)).toEqual(['c', 'a', 'b']);
  });
});

describe('displayedStatus', () => {
  it('says when a running bot waits for the user', () => {
    expect(displayedStatus(bot({}))).toBe('running');
    expect(displayedStatus(bot({ activation_code: 'ABC' }))).toBe('blocked');
    expect(displayedStatus(bot({ status: 'stopped', last_error: 'x' }))).toBe('stopped');
  });
});
