import type { EpicAccount, EpicGames } from './epic.service';

/** What happens to the free games of a connected account. */
export type EpicState = 'login' | 'yours' | 'checking' | 'done';

/** Why the user has to look: Epic wants a captcha, has refused or has not given the game. */
const FOR_THE_USER = ['challenge', 'checkout', 'blocked', 'unconfirmed', 'not free'];

/** The most urgent state of all games. */
export function epicState(account: EpicAccount, games: EpicGames['games']): EpicState {
  if (!account.signed_in) return 'login';
  const claims = games.map(({ title }) => account.games.find((game) => game.title === title));
  if (claims.some((claim) => claim?.state === 'open' && FOR_THE_USER.includes(claim.detail))) {
    return 'yours';
  }
  return claims.some((claim) => !claim || claim.state === 'open') ? 'checking' : 'done';
}
