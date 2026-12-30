import { claimState } from './store-claims';
import type { StoreAccount } from './stores.service';

const free = [
  { title: 'Star Ferry', ends_at: '2026-01-15T16:00:00Z' },
  { title: 'Moon Farm', ends_at: '2026-01-15T16:00:00Z' },
];
const claim = (title: string, state: 'claimed' | 'owned' | 'open', detail = '') =>
  ({ title, state, detail, store: 'epic', redeemed: false }) as StoreAccount['games'][number];
const account = (...games: StoreAccount['games']): StoreAccount => ({
  name: 'Alice',
  signed_in: true,
  last_checked_at: null,
  options: { mobile: false, discounts: false },
  games,
});

describe('claimState', () => {
  it('shows the most urgent state', () => {
    const done = claim('Star Ferry', 'claimed');
    expect(claimState(account(done, claim('Moon Farm', 'owned')), free)).toBe('done');
    expect(claimState(account(done), free)).toBe('checking');
    expect(claimState(account(done, claim('Moon Farm', 'open', 'no answer')), free)).toBe(
      'checking',
    );
    expect(claimState(account(claim('Moon Farm', 'open', 'challenge')), free)).toBe('yours');
    expect(claimState({ ...account(done), signed_in: false }, free)).toBe('login');
  });

  it('is done without free games', () => {
    expect(claimState(account(), [])).toBe('done');
  });
});
