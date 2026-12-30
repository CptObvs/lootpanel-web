import { burst } from '../../shared/effects';
import { playSound } from './sounds';

/** From here on, everyone sees it in the list of the week. Same as in the backend. */
const BIG_WIN = 100;

export const isBigWin = (gain: number): boolean => gain >= BIG_WIN;

/** What the user sees and hears after a round. */
export function celebrate(gain: number, origin: Element): void {
  if (gain > 0) {
    burst(origin);
    playSound(isBigWin(gain) ? 'bigWin' : 'win');
  } else if (gain < 0) playSound('lose');
}
