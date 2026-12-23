import type { Instance } from '../../shared/miner-types';
import { countBots } from './bot-counts';

const bot = (user_id: string, status: Instance['status']) => ({ user_id, status }) as Instance;

describe('countBots', () => {
  it('counts per owner', () => {
    const counts = countBots([bot('a', 'running'), bot('b', 'stopped'), bot('a', 'starting')]);
    expect(counts.get('a')).toEqual({ running: 1, total: 2 });
    expect(counts.get('b')).toEqual({ running: 0, total: 1 });
  });
});
