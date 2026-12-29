import { summarize } from './attention';
import type { Instance } from './miner-types';

const bot = (changes: Partial<Instance>) =>
  ({
    status: 'running',
    last_error: null,
    retry_at: null,
    activation_code: null,
    kick_login: null,
    login_store: null,
    store_logins: [],
    ...changes,
  }) as Instance;

describe('summarize', () => {
  it('tells how many bots run and need the user', () => {
    expect(summarize([bot({}), bot({})])).toBe('2 of 2 running');
    expect(summarize([bot({}), bot({ status: 'stopped' })])).toBe('1 of 2 running');
    expect(
      summarize([bot({ activation_code: 'ABC' }), bot({ status: 'stopped', last_error: 'x' })]),
    ).toBe('1 of 2 running · 2 bots need you');
    expect(summarize([bot({ store_logins: [{ store: 'gog', state: 'waiting' }] })])).toBe(
      '1 of 1 running · 1 bot needs you',
    );
    expect(summarize([bot({ store_logins: [{ store: 'epic', state: 'captcha' }] })])).toBe(
      '1 of 1 running · 1 bot needs you',
    );
    expect(summarize([bot({ login_store: 'steam' })])).toBe('1 of 1 running · 1 bot needs you');
    const kick_login = {
      signed_in: false,
      url: null,
      code: null,
      expires_at: null,
      token_failed: false,
    };
    expect(summarize([bot({ kick_login })])).toBe('1 of 1 running · 1 bot needs you');
    expect(
      summarize([bot({ status: 'stopped', last_error: 'x', retry_at: '2026-01-01T00:00:00Z' })]),
    ).toBe('0 of 1 running');
    expect(summarize([bot({ crashing: true })])).toBe('1 of 1 running · 1 bot needs you');
  });
});
