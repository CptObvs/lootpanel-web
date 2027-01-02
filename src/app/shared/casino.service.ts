import { Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import type { components } from '../api/schema';

export type Casino = components['schemas']['CasinoResponse'];
export type BlackjackPlayer = components['schemas']['BlackjackPlayer'];
export type BlackjackTable = components['schemas']['BlackjackTable'];
export type RouletteBet = components['schemas']['RouletteBet'];
export type RouletteField = components['schemas']['RouletteField'];
export type Reaction = components['schemas']['Reaction'];
/** In the order in which they are offered. */
export const REACTIONS: Reaction[] = ['heart', 'crown', 'ghost'];
export type CasinoGame = components['schemas']['TableReactionRequest']['game'];
/** Only comes as an event, which is not part of the API description. */
export interface UserReaction {
  user_id: string;
  username: string;
  reaction: Reaction;
}
export type TableReaction = UserReaction & { game: CasinoGame };
export type RouletteTable = components['schemas']['RouletteTable'];

/** Games against the house, for coins that nobody can buy. */
@Service()
export class CasinoService {
  overview() {
    return request(api.GET('/casino'));
  }

  roulette() {
    return request(api.GET('/casino/roulette'));
  }

  /** Replaces all bets of the user in this round. None means to step back. */
  bet(bets: RouletteBet[], ready: boolean) {
    return request(api.PUT('/casino/roulette/bets', { body: { bets, ready } }));
  }

  /** Shows everybody at the table a picture for a moment. */
  react(game: CasinoGame, reaction: Reaction) {
    return request(api.POST('/casino/reactions', { body: { game, reaction } }));
  }

  blackjack() {
    return request(api.GET('/casino/blackjack'));
  }

  /** Takes a seat for the next round, which may start at once. */
  sitDown(bet: number) {
    return request(api.POST('/casino/blackjack', { body: { bet } }));
  }

  move(move: 'hit' | 'stand' | 'double' | 'split') {
    return request(api.POST(`/casino/blackjack/${move}`));
  }
}
