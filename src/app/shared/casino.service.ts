import { Service } from '@angular/core';
import { api } from '../api/client';
import { request } from '../api/request';
import type { components } from '../api/schema';

export type Casino = components['schemas']['CasinoResponse'];
export type BlackjackRound = components['schemas']['BlackjackResponse'];
export type RouletteBet = components['schemas']['RouletteBet'];
export type RouletteField = components['schemas']['RouletteField'];

/** Games against the house, for coins that nobody can buy. */
@Service()
export class CasinoService {
  overview() {
    return request(api.GET('/casino'));
  }

  spin(bets: RouletteBet[]) {
    return request(api.POST('/casino/roulette', { body: { bets } }));
  }

  deal(bet: number) {
    return request(api.POST('/casino/blackjack', { body: { bet } }));
  }

  move(move: 'hit' | 'stand' | 'double') {
    return request(api.POST(`/casino/blackjack/${move}`));
  }
}
