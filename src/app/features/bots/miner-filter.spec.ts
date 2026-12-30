import type { Instance } from '../../shared/miner-types';
import { matchesMiner, type MinerFilter } from './miner-filter';

describe('matchesMiner', () => {
  const miner = {
    id: '1',
    twitch_username: 'Alice_TV',
    status: 'running',
    last_error: null,
    activation_code: null,
    kick_login: null,
    needs_login: false,
    login_store: null,
    store_logins: [] as object[],
  };
  const matches = (text: string, state: MinerFilter['state'] = 'all') =>
    matchesMiner(miner as Instance, 'Main', { text, state });

  it('finds the name and Twitch name', () => {
    expect(['', ' main ', 'ALICE'].every((text) => matches(text))).toBe(true);
    expect(matches('carol')).toBe(false);
  });

  it('needs text and state to match', () => {
    expect(matches('main', 'on')).toBe(true);
    expect(matches('main', 'off')).toBe(false);
    expect(matches('main', 'attention')).toBe(false);
  });
});
