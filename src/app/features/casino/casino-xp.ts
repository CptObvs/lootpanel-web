const CASINO_FACTOR = 2;

const ofDay = (stake: number): number => Math.floor(CASINO_FACTOR * Math.sqrt(stake));

/** What a bet brings after everything that was bet on the same day. Same as in the backend. */
export const xpFor = (stakedToday: number, stake: number): number =>
  ofDay(stakedToday + stake) - ofDay(stakedToday);

/** @property table where the stars come from */
export interface PlayedRound {
  stake: number;
  table: Element;
}
