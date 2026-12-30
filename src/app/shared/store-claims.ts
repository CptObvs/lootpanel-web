import type { StoreAccount } from './stores.service';

/** What happens to the free games of a connected account. */
export type ClaimState = 'login' | 'yours' | 'checking' | 'done';

/** Without an answer, LootPanel tries again. In all other cases the user has to look. */
const TRIES_AGAIN = 'no answer';

/** The most urgent state of all games. */
export function claimState(account: StoreAccount, games: { title: string }[]): ClaimState {
  if (!account.signed_in) return 'login';
  const claims = games.map(({ title }) => account.games.find((game) => game.title === title));
  if (claims.some((claim) => claim?.state === 'open' && claim.detail !== TRIES_AGAIN)) {
    return 'yours';
  }
  return claims.some((claim) => !claim || claim.state === 'open') ? 'checking' : 'done';
}
