import { epicState } from './epic-claims';
import type { EpicAccount } from './epic.service';

const free = [
  { title: 'Star Ferry', ends_at: '2026-01-15T16:00:00Z' },
  { title: 'Moon Farm', ends_at: '2026-01-15T16:00:00Z' },
];
const claim = (title: string, state: 'claimed' | 'owned' | 'open', detail = '') =>
  ({ title, state, detail, store: 'epic', redeemed: false }) as EpicAccount['games'][number];
const account = (...games: EpicAccount['games']): EpicAccount => ({
  name: 'Alice',
  signed_in: true,
  last_checked_at: null,
  games,
});

describe('epicState', () => {
  it('shows the most urgent state', () => {
    const done = claim('Star Ferry', 'claimed');
    expect(epicState(account(done, claim('Moon Farm', 'owned')), free)).toBe('done');
    expect(epicState(account(done), free)).toBe('checking');
    expect(epicState(account(done, claim('Moon Farm', 'open', 'no answer')), free)).toBe(
      'checking',
    );
    expect(epicState(account(claim('Moon Farm', 'open', 'challenge')), free)).toBe('yours');
    expect(epicState({ ...account(done), signed_in: false }, free)).toBe('login');
  });

  it('is done without free games', () => {
    expect(epicState(account(), [])).toBe('done');
  });
});
