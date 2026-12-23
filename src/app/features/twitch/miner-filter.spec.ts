import type { Instance } from '../../shared/miner-types';
import { matchesMiner } from './miner-filter';

describe('matchesMiner', () => {
  const miner = { id: '1', twitch_username: 'Alice_TV', status: 'running' };
  const matches = (text: string, status: 'all' | 'running' | 'stopped' = 'all') =>
    matchesMiner(miner as Instance, ['Main', 'bob'], { text, status });

  it('finds the name, Twitch name and owner', () => {
    expect(['', ' main ', 'alice', 'BOB'].every((text) => matches(text))).toBe(true);
    expect(matches('carol')).toBe(false);
  });

  it('needs text and status to match', () => {
    expect(matches('main', 'running')).toBe(true);
    expect(matches('main', 'stopped')).toBe(false);
  });
});
