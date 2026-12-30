import type { Duel } from '../../shared/instances.service';
import type { SpriteName } from '../../shared/sprites';

export const DUEL_SPRITES = { hunt: 'chest', heist: 'coin' } as const satisfies Record<
  Duel['game'],
  SpriteName
>;
export const DUEL_GAMES = Object.keys(DUEL_SPRITES) as Duel['game'][];
